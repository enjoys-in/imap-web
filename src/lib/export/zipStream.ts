import type { ByteSink } from './byteSink';
import { crc32, dosDateTime } from './zip';

/**
 * Streaming ZIP writer (STORE, no compression) that writes each entry to a
 * ByteSink as soon as it is added, so an archive never has to fit in memory.
 *
 * - Entries given as bytes get their CRC and sizes in the local header (the
 *   most compatible layout).
 * - Entries given as a stream are written with a data descriptor (flag bit
 *   3): CRC and sizes are computed while streaming and follow the data.
 * - ZIP64 records are added once offsets or the entry count no longer fit in
 *   32/16 bits, so archives may exceed 4 GiB. A single entry must stay under
 *   4 GiB (far above any mail server's message limit).
 */

const MAX32 = 0xffffffff;
const MAX16 = 0xffff;

interface CentralRecord {
  name: Uint8Array;
  crc: number;
  size: number;
  offset: number;
  time: number;
  date: number;
  flags: number;
}

export interface ZipStreamOptions {
  /** Offsets at or above this use ZIP64 fields. Lower it only to test that path. */
  zip64Threshold?: number;
}

/** Writes a number up to 2^53 as a little-endian 64-bit field. */
function setUint64(view: DataView, at: number, value: number): void {
  view.setUint32(at, value % 0x100000000, true);
  view.setUint32(at + 4, Math.floor(value / 0x100000000), true);
}

export class ZipStreamWriter {
  private offset = 0;
  private readonly records: CentralRecord[] = [];
  private readonly encoder = new TextEncoder();
  private readonly threshold: number;

  constructor(
    private readonly sink: ByteSink,
    options: ZipStreamOptions = {}
  ) {
    this.threshold = options.zip64Threshold ?? MAX32;
  }

  private async put(bytes: Uint8Array): Promise<void> {
    if (bytes.length === 0) return;
    await this.sink.write(bytes);
    this.offset += bytes.length;
  }

  private localHeader(record: Omit<CentralRecord, 'offset'>, known: boolean): Uint8Array {
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true); // version needed
    header.setUint16(6, record.flags, true);
    header.setUint16(8, 0, true); // STORE
    header.setUint16(10, record.time, true);
    header.setUint16(12, record.date, true);
    header.setUint32(14, known ? record.crc : 0, true);
    header.setUint32(18, known ? record.size : 0, true);
    header.setUint32(22, known ? record.size : 0, true);
    header.setUint16(26, record.name.length, true);
    header.setUint16(28, 0, true);
    return new Uint8Array(header.buffer);
  }

  /** Adds one file. Entries are written in the order they are added; do not call concurrently. */
  async addEntry(name: string, data: Uint8Array | AsyncIterable<Uint8Array>, date = new Date()): Promise<void> {
    const encodedName = this.encoder.encode(name);
    const stamp = dosDateTime(date);
    const offset = this.offset;
    const streamed = !(data instanceof Uint8Array);
    const base = { name: encodedName, time: stamp.time, date: stamp.date, flags: 0x0800 | (streamed ? 0x0008 : 0) };

    if (!streamed) {
      if (data.length >= MAX32) throw new Error(`${name} is too large for a ZIP entry.`);
      const record = { ...base, crc: crc32(data), size: data.length };
      await this.put(this.localHeader(record, true));
      await this.put(encodedName);
      await this.put(data);
      this.records.push({ ...record, offset });
      return;
    }

    await this.put(this.localHeader({ ...base, crc: 0, size: 0 }, false));
    await this.put(encodedName);
    let crc = 0;
    let size = 0;
    for await (const chunk of data) {
      crc = crc32(chunk, crc);
      size += chunk.length;
      if (size >= MAX32) throw new Error(`${name} is too large for a ZIP entry.`);
      await this.put(chunk);
    }
    const descriptor = new DataView(new ArrayBuffer(16));
    descriptor.setUint32(0, 0x08074b50, true);
    descriptor.setUint32(4, crc, true);
    descriptor.setUint32(8, size, true);
    descriptor.setUint32(12, size, true);
    await this.put(new Uint8Array(descriptor.buffer));
    this.records.push({ ...base, crc, size, offset });
  }

  private centralEntry(record: CentralRecord): Uint8Array {
    const zip64 = record.offset >= this.threshold;
    const extraLength = zip64 ? 12 : 0;
    const view = new DataView(new ArrayBuffer(46 + record.name.length + extraLength));
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, zip64 ? 45 : 20, true); // version made by
    view.setUint16(6, zip64 ? 45 : 20, true); // version needed
    view.setUint16(8, record.flags, true);
    view.setUint16(10, 0, true); // STORE
    view.setUint16(12, record.time, true);
    view.setUint16(14, record.date, true);
    view.setUint32(16, record.crc, true);
    view.setUint32(20, record.size, true);
    view.setUint32(24, record.size, true);
    view.setUint16(28, record.name.length, true);
    view.setUint16(30, extraLength, true);
    view.setUint32(42, zip64 ? MAX32 : record.offset, true);
    const bytes = new Uint8Array(view.buffer);
    bytes.set(record.name, 46);
    if (zip64) {
      const at = 46 + record.name.length;
      view.setUint16(at, 0x0001, true); // ZIP64 extended information
      view.setUint16(at + 2, 8, true);
      setUint64(view, at + 4, record.offset);
    }
    return bytes;
  }

  /** Writes the central directory and closes the sink. */
  async finish(): Promise<void> {
    const centralOffset = this.offset;
    for (const record of this.records) await this.put(this.centralEntry(record));
    const centralSize = this.offset - centralOffset;
    const count = this.records.length;
    const zip64 = count >= MAX16 || centralOffset >= this.threshold || centralSize >= this.threshold;

    if (zip64) {
      const recordOffset = this.offset;
      const record = new DataView(new ArrayBuffer(56));
      record.setUint32(0, 0x06064b50, true);
      setUint64(record, 4, 44); // size of the rest of this record
      record.setUint16(12, 45, true);
      record.setUint16(14, 45, true);
      setUint64(record, 24, count);
      setUint64(record, 32, count);
      setUint64(record, 40, centralSize);
      setUint64(record, 48, centralOffset);
      await this.put(new Uint8Array(record.buffer));

      const locator = new DataView(new ArrayBuffer(20));
      locator.setUint32(0, 0x07064b50, true);
      setUint64(locator, 8, recordOffset);
      locator.setUint32(16, 1, true); // total disks
      await this.put(new Uint8Array(locator.buffer));
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, zip64 ? MAX16 : count, true);
    end.setUint16(10, zip64 ? MAX16 : count, true);
    end.setUint32(12, zip64 ? MAX32 : centralSize, true);
    end.setUint32(16, zip64 ? MAX32 : centralOffset, true);
    await this.put(new Uint8Array(end.buffer));
    await this.sink.close();
  }
}
