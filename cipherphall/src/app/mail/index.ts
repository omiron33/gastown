// src/app/mail/index.ts
// Fixer Mail System - Dead drop messaging for runners and fixers

// Types
export type {
  Fixer,
  AgentRecipient,
  MailRecipient,
  RecipientType,
  MailMessage,
  MailThread,
  MailAttachment,
  RunnerReport,
  MailState,
  MailTemplate,
} from "./mailTypes";

export {
  DEFAULT_FIXERS,
  DEFAULT_AGENTS,
  FIXER_STYLES,
  MAIL_TEMPLATES,
  initialMailState,
  getAllRecipients,
  getRecipientName,
  getRecipientHandle,
  getRecipientId,
  isRecipientOnline,
  getRecipientAddress,
} from "./mailTypes";

// Components
export { MailDrop } from "./MailDrop";
export { MessageThread } from "./MessageThread";
export { ComposeMessage } from "./ComposeMessage";
export type { MailSendPayload } from "./ComposeMessage";

// Services
export {
  createMailService,
  demoMailService,
} from "./mailService";
export type { MailService, MailSendResult, MailServiceConfig } from "./mailService";
