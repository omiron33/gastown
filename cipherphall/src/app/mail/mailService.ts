// src/app/mail/mailService.ts
// Mail Service - Handles sending mail to fixers, agents, and rigs
// Integrates with Gas Town backend commands

import type { MailSendPayload } from "./ComposeMessage";
import type { MailRecipient, AgentRecipient } from "./mailTypes";

/**
 * Result of a mail send operation
 */
export interface MailSendResult {
  success: boolean;
  error?: string;
  messageId?: string;
}

/**
 * Mail service configuration
 */
export interface MailServiceConfig {
  /** Function to invoke Tauri command (for Tauri app) */
  invoke?: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  /** Function to execute gt command (for web/demo mode) */
  execGt?: (args: string[]) => Promise<string>;
  /** Whether to use demo mode (no actual sending) */
  demoMode?: boolean;
}

/**
 * Create a mail service with the given configuration
 */
export function createMailService(config: MailServiceConfig = {}) {
  const { invoke, execGt, demoMode = false } = config;

  /**
   * Send mail to an agent (mayor, polecat, crew, etc.)
   */
  async function sendToAgent(
    agent: AgentRecipient,
    subject: string,
    body: string
  ): Promise<MailSendResult> {
    if (demoMode) {
      console.log(`[DEMO] Sending mail to agent ${agent.address}:`, { subject, body });
      return { success: true, messageId: `demo-${Date.now()}` };
    }

    // For mayor, use special handling
    if (agent.role === "mayor") {
      return sendToMayor(subject, body);
    }

    // For other agents, use gt mail send or gt nudge
    const address = agent.address;

    if (invoke) {
      try {
        await invoke("mail_send", {
          address,
          subject,
          message: body,
        });
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to send mail",
        };
      }
    }

    if (execGt) {
      try {
        await execGt(["mail", "send", address, "-s", subject, "-m", body]);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to send mail",
        };
      }
    }

    return { success: false, error: "No backend available" };
  }

  /**
   * Send mail to the mayor (special tmux session handling)
   */
  async function sendToMayor(
    subject: string,
    body: string
  ): Promise<MailSendResult> {
    if (demoMode) {
      console.log(`[DEMO] Sending to Mayor:`, { subject, body });
      return { success: true, messageId: `demo-mayor-${Date.now()}` };
    }

    // Mayor messages go through tmux session
    const message = `[MAIL: ${subject}]\n${body}`;

    if (invoke) {
      try {
        await invoke("mayor_send", { message });
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to send to Mayor",
        };
      }
    }

    if (execGt) {
      try {
        // Use nudge for mayor communication
        await execGt(["nudge", "mayor", "-m", message]);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to send to Mayor",
        };
      }
    }

    return { success: false, error: "No backend available" };
  }

  /**
   * Send mail to a fixer (demo contacts)
   */
  async function sendToFixer(
    fixerId: string,
    subject: string,
    body: string
  ): Promise<MailSendResult> {
    if (demoMode) {
      console.log(`[DEMO] Sending mail to fixer ${fixerId}:`, { subject, body });
      return { success: true, messageId: `demo-fixer-${Date.now()}` };
    }

    // Fixers are demo contacts - just log and pretend success
    // In a real implementation, these might map to actual addresses
    console.log(`[Fixer Mail] To: ${fixerId}, Subject: ${subject}`);
    return { success: true, messageId: `fixer-${Date.now()}` };
  }

  /**
   * Send mail using a MailSendPayload from ComposeMessage
   */
  async function send(payload: MailSendPayload): Promise<MailSendResult> {
    const { message, recipient, address } = payload;

    if (recipient.type === "agent") {
      return sendToAgent(recipient.data, message.subject, message.body);
    }

    return sendToFixer(recipient.data.id, message.subject, message.body);
  }

  /**
   * Nudge an agent (lightweight notification)
   */
  async function nudge(target: string, message: string): Promise<MailSendResult> {
    if (demoMode) {
      console.log(`[DEMO] Nudging ${target}:`, message);
      return { success: true };
    }

    if (invoke) {
      try {
        await invoke("nudge", { target, message });
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to nudge",
        };
      }
    }

    if (execGt) {
      try {
        await execGt(["nudge", target, "-m", message]);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to nudge",
        };
      }
    }

    return { success: false, error: "No backend available" };
  }

  return {
    send,
    sendToAgent,
    sendToMayor,
    sendToFixer,
    nudge,
  };
}

/**
 * Default mail service (demo mode)
 */
export const demoMailService = createMailService({ demoMode: true });

/**
 * Type for the mail service
 */
export type MailService = ReturnType<typeof createMailService>;
