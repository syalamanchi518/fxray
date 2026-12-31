import { deliverFeedback, toFeedbackRecord } from "../feedbackDelivery";

/** Tells the maintainer about a repeated failure, as a row in the private feedback sheet they already read. */
export async function sendAlert(text: string): Promise<void> {
  const result = await deliverFeedback(toFeedbackRecord({ category: "system-alert", message: text, email: null }), {
    url: process.env.FEEDBACK_WEBHOOK_URL,
    secret: process.env.FEEDBACK_WEBHOOK_SECRET,
  });
  if (result !== "saved") console.error(`[refresh] alert not delivered (${result}): ${text}`);
}
