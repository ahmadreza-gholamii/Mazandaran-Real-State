
export const metadata = {
  title: "Privacy Policy",
  description: "Learn how we collect, use, and protect your personal information.",
};
const sections = [
  {
    title: "1. Information We Collect",
    content: "When you create an account or use our website, we may collect personal information such as your email address and other information you voluntarily provide. When a signed-in visitor reveals a listing phone number or clicks its call link, we may associate their account contact details with a private lead visible to the listing owner and authorized administrators. Contact details are not independently verified. A signed-in user may report a listing; reporter identity is restricted to the moderation system and is never shown to public users or listing owners. For listing analytics, we use a first-party anonymous browser identifier to count deduplicated listing views and contact actions. We do not retain raw IP addresses or browser fingerprints; a keyed, short-lived network-address hash is used only to limit automated or repeated analytics requests.",
  },
  {
    title: "2. How We Use Your Information",
    content: "We use your information to create and manage user accounts, provide password reset functionality, send essential account notifications, maintain website security, help listing owners follow up with interested visitors, and understand listing performance through aggregated, anonymous analytics. Signed-in users may save private property search criteria; we use those preferences only to return matching published listings and prepare deduplicated match records. Saved searches are visible only to their owner.",
  },
  {
    title: "3. Transactional Emails",
    content: "We use Resend to send password reset links and password-change notifications. Your email address may be shared with Resend solely to deliver these security-related messages.",
  },
  {
    title: "4. Marketing Communications",
    content: "We do not send marketing or promotional emails without your explicit consent. If we introduce newsletters or promotional communications in the future, you will be given an appropriate choice to subscribe or unsubscribe.",
  },
  {
    title: "5. Data Sharing",
    content: "We do not sell, rent, or trade your personal information. We may share limited information with trusted service providers when necessary to operate our website, provide services, and deliver transactional emails.",
  },
  {
    title: "6. Data Security",
    content: "We take reasonable technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of electronic storage or transmission is completely secure.",
  },
  {
    title: "7. Data Retention",
    content: "We retain personal information only for as long as necessary to provide our services, fulfill legitimate business purposes, and comply with applicable legal obligations.",
  },
  {
    title: "8. Your Privacy Rights",
    content: "Depending on your location and applicable privacy laws, you may have the right to request access to, correction of, or deletion of your personal information. You may also have the right to object to or restrict certain processing activities.",
  },
  {
    title: "9. Cookies",
    content: "Our website uses cookies for authentication and functionality. A signed, first-party anonymous visitor cookie may be stored for up to 90 days to deduplicate listing analytics. Analytics records store a keyed hash of that identifier, not the raw cookie value, and listing events are removed when the listing is deleted.",
  },
  {
    title: "10. Changes to This Privacy Policy",
    content: "We may update this Privacy Policy from time to time. Any changes will be published on this page with an updated effective date.",
  },
  {
    title: "11. Contact Us",
    content: "If you have questions about this Privacy Policy or how your personal information is handled, please contact us using the contact details provided below.",
  },
];
export default function PrivacyPolicyPage() {
  const effectiveDate = "December 18, 2026";
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-16 text-gray-800 dark:bg-gray-950 dark:text-gray-200 sm:px-6">
      <article className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-10">
        <div className="mb-10 border-b border-gray-200 pb-8 dark:border-gray-800">
          <p className="mb-3 text-sm font-medium text-blue-600 dark:text-blue-400">
            LEGAL INFORMATION
          </p>
          <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm leading-7 text-gray-500 dark:text-gray-400">
            Effective date: {effectiveDate}
          </p>
          <p className="mt-5 leading-8 text-gray-600 dark:text-gray-300">
            Your privacy matters to us. This Privacy Policy explains how we
            collect, use, store, and protect your personal information when
            you access or use our website.
          </p>
        </div>
        <div className="space-y-9">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="mb-3 text-lg font-semibold">
                {section.title}
              </h2>
              <p className="text-sm leading-8 text-gray-600 dark:text-gray-400">
                {section.content}
              </p>
            </section>
          ))}
        </div>
        <div className="mt-12 rounded-xl bg-gray-100 p-5 dark:bg-gray-800">
          <h2 className="mb-2 font-semibold">Contact Information</h2>
          <p className="text-sm leading-7 text-gray-600 dark:text-gray-300">
            Website: [KhanehYar]
            <br />
            Email: [ahmdreza.gholamii@gmail.com]
          </p>
        </div>
      </article>
    </main>
  );
}
