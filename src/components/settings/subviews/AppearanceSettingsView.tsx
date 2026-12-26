'use client';

import React from 'react';
import { AppearanceLivePreview } from './appearance/AppearanceLivePreview';
import { DesignStyleSelector } from './appearance/DesignStyleSelector';
import { ThemeModeSelector } from './appearance/ThemeModeSelector';
import { ColorThemePicker } from './appearance/ColorThemePicker';
import { AccentColorPicker } from './appearance/AccentColorPicker';
import { SurfaceEffectSelector } from './appearance/SurfaceEffectSelector';
import { HeaderThemeSelector } from './appearance/HeaderThemeSelector';
import { DisplayDensitySelector } from './appearance/DisplayDensitySelector';
import { TypographySelector } from './appearance/TypographySelector';
import { MessageListAppearanceSection } from './appearance/MessageListAppearanceSection';
import { MessageListStylingSection } from './appearance/MessageListStylingSection';
import { SidebarAppearanceSection } from './appearance/SidebarAppearanceSection';
import { EmailReaderAppearanceSection } from './appearance/EmailReaderAppearanceSection';
import { ReadingPaneQuickSelector } from './appearance/ReadingPaneQuickSelector';
import { ThemeImportExportCard } from './appearance/ThemeImportExportCard';
import { ShapeLayoutSelector } from './appearance/ShapeLayoutSelector';
import { CustomCssCard } from './appearance/CustomCssCard';

const CARD_CLASS =
  'p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#1a1a1a]/80 transition-all';

export function AppearanceSettingsView() {
  return (
    <div className="space-y-6 max-w-4xl text-neutral-800 dark:text-neutral-100 pb-16">
      <div className="pb-3 border-b border-neutral-200 dark:border-[#2b2b2b]">
        <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          Appearance & Themes
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Pick a Look/Style (Default, Windows, Apple, Google, Outlook, Proton) with light and dark themes, then fine-tune typeface, corners, selection, list layout and colors — or add your own CSS.
        </p>
      </div>

      {/* Live Preview */}
      <AppearanceLivePreview />

      {/* 1. Look / Style */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <DesignStyleSelector />
      </div>

      {/* 2. Theme Mode (+ Scheduled Auto) */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <ThemeModeSelector />
      </div>

      {/* 3. Color Theme Presets */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <ColorThemePicker />
      </div>

      {/* 4. Accent Color (+ Custom Hex) */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <AccentColorPicker />
      </div>

      {/* 5. Surface Finish (Solid / Mica / Glass) */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <SurfaceEffectSelector />
      </div>

      {/* 6. Top Header Theme */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <HeaderThemeSelector />
      </div>

      {/* 7. Display Density */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <DisplayDensitySelector />
      </div>

      {/* 8. Typography & Font Scale */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <TypographySelector />
      </div>

      {/* 8b. Corners, Selection & List Rows */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <ShapeLayoutSelector />
      </div>

      {/* 9. Message List Snippets & Avatars */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <MessageListAppearanceSection />
      </div>

      {/* 10. Message List Styling & Prominence */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <MessageListStylingSection />
      </div>

      {/* 11. Folder Sidebar Mode & Badges */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <SidebarAppearanceSection />
      </div>

      {/* 12. Email Reader HTML View */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <EmailReaderAppearanceSection />
      </div>

      {/* 13. Reading Pane Layout */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <ReadingPaneQuickSelector />
      </div>

      {/* 14. Custom CSS */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <CustomCssCard />
      </div>

      {/* 15. Import / Export / Save / Reset */}
      <div data-ui="appearance-card" className={CARD_CLASS}>
        <ThemeImportExportCard />
      </div>
    </div>
  );
}
