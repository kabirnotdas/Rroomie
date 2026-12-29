// The words of each email. Messages and answers are never included.
const site = 'https://kabirnotdas.github.io/Rroomie/';
type Alert = { kind: string; name?: string; count?: number };

const emails: Record<string, (alert: Alert) => [subject: string, text: string, page: string]> = {
  match: ({ name }) => [`You matched with ${name}`, `${name} liked you back. Say hello and see if you’re a good fit.`, 'matches'],
  message: ({ name }) => [`New message from ${name}`, `${name} sent you a message on Roomie.`, 'matches'],
  fits: ({ count }) => [
    count === 1 ? 'Someone new fits you' : `${count} new people fit you`,
    'New people who want the same area as you joined Roomie. Have a look at their homes.',
    'discover',
  ],
  checked: () => ['Your photos are checked', 'Your selfie matched your photos, so your profile now says “Photos checked”. We’ve deleted the selfie.', 'me'],
  declined: () => ['Your selfie didn’t match', 'We couldn’t match your selfie with your photos, and we’ve deleted it. Check that every photo shows your face clearly, then try again.', 'me'],
  selfie: () => ['A selfie is waiting', 'Someone wants their photos checked. Open My profile, then Check selfies.', 'me'],
  report: () => ['New report on Roomie', 'Someone reported a person. Open the reports table in Supabase to read it.', 'me'],
};

export function write(alert: Alert) {
  const [subject, text, page] = emails[alert.kind](alert);
  // Emails to the Roomie team have no off switch.
  const isTeam = alert.kind === 'selfie' || alert.kind === 'report';
  const off = isTeam ? '' : `\n\nDon’t want these emails? Turn them off in My profile: ${site}#me`;
  return { subject, text: `${text}\n\nOpen Roomie: ${site}#${page}${off}` };
}
