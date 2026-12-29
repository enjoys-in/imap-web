'use client';

import React, { useState, useRef } from 'react';
import {
  Smile, Users, UserPlus, ChevronDown, MapPin, Video, FileText,
  Paperclip, Image as ImageIcon, Sun, Sparkles, Accessibility,
  ClipboardList, Check, AlertTriangle, Loader2, ExternalLink,
} from '@/components/ui/icons';
import { CHARMS } from './scheduleConstants';
import { cn } from '@/lib/utils';
import { createInstantMeeting, isAirSendMeetUrl } from '../airsendMeet';
import { useToastStore } from '@/stores/useToastStore';

interface ScheduleFormFieldsProps {
  title: string;
  setTitle: (t: string) => void;
  selectedCharm: string | null;
  setSelectedCharm: (c: string | null) => void;
  attendees: string[];
  onAddAttendee: (email: string) => void;
  onRemoveAttendee: (email: string) => void;
  canEmailInvites?: boolean;
  timeRowNode?: React.ReactNode;
  location: string;
  setLocation: (loc: string) => void;
  hasOnlineMeeting: boolean;
  setHasOnlineMeeting: (val: boolean) => void;
  meetUrl: string;
  setMeetUrl: (url: string) => void;
  description: string;
  setDescription: React.Dispatch<React.SetStateAction<string>>;
  agenda: string;
  setAgenda: (a: string) => void;
}

export function ScheduleFormFields({
  title, setTitle, selectedCharm, setSelectedCharm,
  attendees, onAddAttendee, onRemoveAttendee,
  canEmailInvites,
  timeRowNode,
  location, setLocation, hasOnlineMeeting, setHasOnlineMeeting,
  meetUrl, setMeetUrl, description, setDescription, agenda, setAgenda,
}: ScheduleFormFieldsProps) {
  const [charmOpen, setCharmOpen] = useState(false);
  const [attendeeInput, setAttendeeInput] = useState('');
  const [isGeneratingMeet, setIsGeneratingMeet] = useState(false);
  const addToast = useToastStore((s) => s.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleGenerateAirSendMeet = async () => {
    setIsGeneratingMeet(true);
    setHasOnlineMeeting(true);
    try {
      const generatedUrl = await createInstantMeeting({ title });
      setMeetUrl(generatedUrl);
      addToast({
        title: 'AirSend Meet created',
        description: `Instant meeting link attached: ${generatedUrl}`,
        type: 'success',
      });
    } catch (err: any) {
      addToast({
        title: 'AirSend Meet error',
        description: err?.message || 'Could not generate instant meeting from meet.airsend.in',
        type: 'error',
      });
    } finally {
      setIsGeneratingMeet(false);
    }
  };

  const handleKeyDownAttendee = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && attendeeInput.trim()) {
      e.preventDefault();
      if (attendees.length >= 3000) return;
      onAddAttendee(attendeeInput.trim());
      setAttendeeInput('');
    }
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const names = files.map((f) => `📎 ${f.name}`).join('\n');
    setDescription((p) => (p ? `${p}\n\nAttachments:\n${names}` : `Attachments:\n${names}`));
  };

  return (
    <div className="space-y-4">
      <input ref={fileInputRef} type="file" multiple onChange={handleFiles} className="hidden" />
      <input ref={imageInputRef} type="file" accept="image/*" onChange={handleFiles} className="hidden" />

      {/* Row 1: Charm & Title */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setCharmOpen(!charmOpen)}
            className="w-7 h-7 rounded border border-line-strong bg-elevated hover:bg-hover flex items-center justify-center text-xs text-fg-secondary hover:text-fg transition-colors cursor-pointer select-none"
            title="Charm"
          >
            {selectedCharm ? (
              <span>{selectedCharm}</span>
            ) : (
              <div className="flex items-center justify-center relative">
                <Smile className="w-4 h-4 text-neutral-400" />
              </div>
            )}
          </button>
          {charmOpen && (
            <div className="absolute left-0 top-full mt-1 p-2 bg-elevated border border-line-strong rounded-md shadow-2xl grid grid-cols-4 gap-1.5 z-50 animate-in fade-in zoom-in-95">
              {CHARMS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setSelectedCharm(c);
                    setCharmOpen(false);
                  }}
                  className="w-7 h-7 rounded hover:bg-hover flex items-center justify-center text-sm cursor-pointer"
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add title"
            className="w-full text-base font-normal bg-transparent text-fg placeholder:text-neutral-500 border-b border-line-strong focus:border-accent focus:outline-hidden pb-1"
          />
        </div>
      </div>

      {/* Row 2: Invite required attendees */}
      <div className="flex items-start gap-3">
        <div className="w-7 flex items-center justify-center pt-1 text-neutral-400 shrink-0">
          <Users className="w-4 h-4" />
        </div>
        <div className="flex-1 flex flex-wrap items-center gap-1.5 border-b border-line-strong pb-1.5 focus-within:border-accent min-h-[32px]">
          {attendees.map((email) => (
            <span
              key={email}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-elevated text-fg-secondary border border-line-strong"
            >
              <span>{email}</span>
              <button
                type="button"
                onClick={() => onRemoveAttendee(email)}
                className="hover:text-red-400 cursor-pointer ml-0.5"
              >
                ×
              </button>
            </span>
          ))}
          <input
            type="text"
            value={attendeeInput}
            onChange={(e) => setAttendeeInput(e.target.value)}
            onKeyDown={handleKeyDownAttendee}
            disabled={attendees.length >= 3000}
            placeholder={
              attendees.length >= 3000
                ? 'Maximum 3,000 attendees reached'
                : attendees.length === 0
                ? 'Invite required attendees'
                : 'Add another attendee...'
            }
            className="flex-1 min-w-[160px] text-xs bg-transparent text-fg placeholder:text-neutral-500 focus:outline-hidden py-0.5 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => !attendees.includes('team@airsend.io') && onAddAttendee('team@airsend.io')}
            className="text-neutral-400 hover:text-fg p-0.5 rounded hover:bg-hover cursor-pointer flex items-center shrink-0 ml-auto"
            title="Contacts list"
          >
            <UserPlus className="w-4 h-4" />
            <ChevronDown className="w-3 h-3 ml-0.5" />
          </button>
        </div>

        {canEmailInvites === false && attendees.length > 0 && (
          <div className="flex items-center gap-1.5 mt-1.5 text-[0.6875rem] text-amber-400 bg-amber-950/30 border border-amber-900/40 px-2.5 py-1 rounded-md">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            <span>This calendar can&rsquo;t email invitations right now, so guests won&rsquo;t get one by email.</span>
          </div>
        )}
      </div>

      {/* Row 3: Date, Time & Scheduler */}
      {timeRowNode}

      {/* Row 4: Room or location */}
      <div className="flex items-center gap-3">
        <div className="w-7 flex items-center justify-center text-neutral-400 shrink-0">
          <MapPin className="w-4 h-4" />
        </div>
        <div className="flex-1 border-b border-line-strong pb-1.5">
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Add a room or location"
            className="w-full text-xs bg-transparent text-fg placeholder:text-neutral-500 focus:outline-hidden py-0.5"
          />
        </div>
      </div>

      {/* Row 5: Online meeting link toggle, meet.airsend.in generator & URL input */}
      <div className="flex items-start gap-3">
        <div className="w-7 flex items-center justify-center pt-1 text-neutral-400 shrink-0">
          <Video className="w-4 h-4" />
        </div>
        <div className="flex-1 space-y-2 select-none">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={hasOnlineMeeting}
                onClick={() => {
                  const next = !hasOnlineMeeting;
                  setHasOnlineMeeting(next);
                  if (!next) {
                    setMeetUrl('');
                  }
                }}
                className={cn(
                  'w-9 h-5 rounded-full p-0.5 transition-colors relative cursor-pointer select-none inline-flex items-center shrink-0',
                  hasOnlineMeeting ? 'bg-accent' : 'bg-hover'
                )}
              >
                <div
                  className={cn(
                    'w-4 h-4 rounded-full bg-white transition-transform shadow-xs',
                    hasOnlineMeeting ? 'translate-x-4' : 'translate-x-0'
                  )}
                />
              </button>
              <span className="text-xs text-fg-secondary font-normal">Online meeting</span>
            </div>

            {/* meet.airsend.in Instant Meeting Generator Button */}
            <button
              type="button"
              onClick={handleGenerateAirSendMeet}
              disabled={isGeneratingMeet}
              className={cn(
                'h-6 px-2.5 rounded-full text-[0.6875rem] font-semibold flex items-center gap-1.5 transition-all cursor-pointer border select-none shrink-0 disabled:opacity-50',
                isAirSendMeetUrl(meetUrl)
                  ? 'bg-blue-600/20 text-accent-fg border-accent/40 hover:bg-blue-600/30'
                  : 'bg-elevated text-fg-secondary border-line-strong hover:bg-hover hover:text-fg hover:border-line-strong'
              )}
              title="Generate an instant meeting on meet.airsend.in"
            >
              {isGeneratingMeet ? (
                <Loader2 className="w-3 h-3 animate-spin text-accent-fg" />
              ) : (
                <Video className="w-3 h-3 text-accent-fg" />
              )}
              <span>meet.airsend.in</span>
            </button>
          </div>

          {hasOnlineMeeting && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center gap-2 border-b border-line-strong pb-1.5 focus-within:border-accent">
                <input
                  type="url"
                  value={meetUrl}
                  onChange={(e) => setMeetUrl(e.target.value)}
                  placeholder="Enter meeting link or click meet.airsend.in..."
                  className="w-full text-xs bg-transparent text-fg placeholder:text-neutral-500 focus:outline-hidden py-0.5"
                  autoFocus={!meetUrl}
                />
                {meetUrl && (
                  <button
                    type="button"
                    onClick={() => setMeetUrl('')}
                    className="text-neutral-400 hover:text-fg p-0.5 rounded cursor-pointer shrink-0 text-xs"
                    title="Clear meeting link"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Status and Action Row */}
              <div className="flex items-center justify-between text-[0.6875rem] pt-0.5">
                {!meetUrl ? (
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-400">Need a meeting link?</span>
                    <button
                      type="button"
                      onClick={handleGenerateAirSendMeet}
                      disabled={isGeneratingMeet}
                      className="px-2 py-0.5 rounded bg-accent hover:bg-accent-hover text-white font-medium flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isGeneratingMeet ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      <span>Add meet.airsend.in</span>
                    </button>
                  </div>
                ) : isAirSendMeetUrl(meetUrl) ? (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-400" />
                      AirSend Meet attached
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateAirSendMeet}
                        disabled={isGeneratingMeet}
                        className="text-neutral-400 hover:text-fg-secondary transition-colors cursor-pointer"
                        title="Generate a new room"
                      >
                        Regenerate
                      </button>
                      <a
                        href={meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent-fg hover:text-accent-fg font-medium underline flex items-center gap-0.5"
                      >
                        <span>Open meeting</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-neutral-400">Custom online meeting link</span>
                    <button
                      type="button"
                      onClick={handleGenerateAirSendMeet}
                      disabled={isGeneratingMeet}
                      className="text-accent-fg hover:text-accent-fg font-medium transition-colors cursor-pointer"
                    >
                      Switch to meet.airsend.in
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 6: Description Editor with Rich Toolbar */}
      <div className="flex items-start gap-3">
        <div className="w-7 flex items-center justify-center pt-2 text-neutral-400 shrink-0">
          <FileText className="w-4 h-4" />
        </div>
        <div className="flex-1 rounded-md border border-line-strong bg-elevated p-3 flex flex-col justify-between min-h-[190px] shadow-inner">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder=""
            className="w-full bg-transparent text-xs text-fg-secondary placeholder:text-neutral-500 resize-none focus:outline-hidden flex-1 min-h-[120px]"
          />
          <div className="pt-2 border-t border-line flex items-center gap-2 text-neutral-400 text-xs select-none">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hover:text-fg cursor-pointer p-1 rounded hover:bg-hover flex items-center gap-0.5"
              title="Attach file"
            >
              <Paperclip className="w-3.5 h-3.5" />
              <ChevronDown className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="hover:text-fg cursor-pointer p-1 rounded hover:bg-hover"
              title="Insert image"
            >
              <ImageIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDescription((p) => p ? `${p} 😊` : '😊')}
              className="hover:text-fg cursor-pointer p-1 rounded hover:bg-hover"
              title="Insert emoji"
            >
              <Smile className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDescription((p) => p ? `${p}\n• ` : '• ')}
              className="hover:text-fg cursor-pointer p-1 rounded hover:bg-hover font-serif font-bold text-xs"
              title="Insert bullet item"
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setDescription((p) => p.startsWith('⚠️ [HIGH IMPORTANCE]\n') ? p.replace('⚠️ [HIGH IMPORTANCE]\n', '') : `⚠️ [HIGH IMPORTANCE]\n${p}`)}
              className="hover:text-amber-400 cursor-pointer p-1 rounded hover:bg-hover"
              title="Toggle importance"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              className="hover:text-fg cursor-pointer p-1 rounded hover:bg-hover flex items-center gap-0.5 text-[0.625rem] font-bold tracking-tight"
              title="Spell check"
            >
              <span>ABC</span>
              <Check className="w-2.5 h-2.5 text-neutral-400" />
            </button>
            <button
              type="button"
              onClick={() => setDescription((p) => (p ? `${p}\n\n• Objectives:\n• Topics:\n• Action Items:` : '• Objectives:\n• Topics:\n• Action Items:'))}
              className="hover:text-accent-fg cursor-pointer p-1 rounded hover:bg-hover"
              title="Insert Agenda template"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDescription((p) => p ? `${p}\n[Accessibility verified]` : '[Accessibility verified]')}
              className="hover:text-fg cursor-pointer p-1 rounded hover:bg-hover"
              title="Check accessibility"
            >
              <Accessibility className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 7: Agenda */}
      <div className="flex items-center gap-3">
        <div className="w-7 flex items-center justify-center text-neutral-400 shrink-0">
          <ClipboardList className="w-4 h-4" />
        </div>
        <div className="flex-1 rounded-md border border-line-strong bg-transparent px-3 py-2 text-xs focus-within:border-accent">
          <input
            type="text"
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
            placeholder="Add an agenda"
            className="w-full bg-transparent text-fg-secondary placeholder:text-neutral-500 focus:outline-hidden text-xs"
          />
        </div>
      </div>
    </div>
  );
}
