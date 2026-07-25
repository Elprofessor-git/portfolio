import React from 'react';
import { render } from '@react-email/render';

export { ContactNotification } from './contact-notification';
export { ContactConfirmation } from './contact-confirmation';
export type { ContactNotificationProps } from './contact-notification';
export type { ContactConfirmationProps } from './contact-confirmation';

export async function renderEmail<P extends object>(
  Template: React.ComponentType<P>,
  props: P,
): Promise<string> {
  return render(React.createElement(Template, props));
}
