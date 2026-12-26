'use client';

import React from 'react';
import type { MailMessage, MailMessageMetadata } from '@/types';
import { ReadingPanePhishingBanner } from './ReadingPanePhishingBanner';
import { ReadingPaneFollowUpBanner } from './ReadingPaneFollowUpBanner';
import { ReadingPaneThreadSummary } from './ReadingPaneThreadSummary';
import { ReadingPaneUnsubscribeBanner } from './ReadingPaneUnsubscribeBanner';
import { ReadingPanePackageTracker } from './ReadingPanePackageTracker';
import { ReadingPaneOtpBanner } from './ReadingPaneOtpBanner';
import { ReadingPaneRsvpCard } from './ReadingPaneRsvpCard';

interface ReadingPaneBannersProps {
  email: MailMessage | MailMessageMetadata;
  bodyHtml?: string;
  bodyText?: string;
  myEmails: string[];
  onReply: () => void;
}

/** Smart cards above the body: phishing, follow-up, summary, unsubscribe, tracking, OTP, RSVP. */
export function ReadingPaneBanners({ email, bodyHtml, bodyText, myEmails, onReply }: ReadingPaneBannersProps) {
  const content = { bodyHtml, bodyText };
  return (
    <>
      <ReadingPanePhishingBanner emailId={email.id} bodyHtml={bodyHtml} />
      <ReadingPaneFollowUpBanner email={email} myEmails={myEmails} />
      <ReadingPaneThreadSummary emailId={email.id} subject={email.subject} threadCount={email.threadCount} {...content} />
      <ReadingPaneUnsubscribeBanner
        emailId={email.id}
        fromAddress={email.fromAddress}
        fromName={email.fromName}
        {...content}
      />
      <ReadingPanePackageTracker emailId={email.id} subject={email.subject} {...content} />
      <ReadingPaneOtpBanner emailId={email.id} subject={email.subject} {...content} />
      <ReadingPaneRsvpCard email={email} onReply={onReply} {...content} />
    </>
  );
}
