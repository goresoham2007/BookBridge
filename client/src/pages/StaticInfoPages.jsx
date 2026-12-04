import AppShell from '../components/layout/AppShell';
import { usePageMeta } from '../hooks/usePageMeta';

const PAGES = {
  about: {
    title: 'About BookBridge',
    subtitle: 'Donate. Share. Educate.',
    sections: [
      {
        heading: 'Our Mission',
        body: 'BookBridge connects generous donors with students, educators, and verified NGOs so usable textbooks, reference manuals, and exam prep guides never sit idle on a shelf.',
      },
      {
        heading: '100% Free Educational Sharing',
        body: 'Every book listed on BookBridge is shared freely without commercial markup. Donors and receivers coordinate pickup, public meetups, or courier directly.',
      },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    subtitle: 'How donating, requesting, and NGO verification work.',
    sections: [
      {
        heading: 'How are my phone number and address protected?',
        body: 'Your email, phone number, and street address stay hidden on public listings. They are only shared with a counterpart after you explicitly approve a book request.',
      },
      {
        heading: 'How do NGOs and schools get verified?',
        body: 'Submit your organization registration or 80G certificate from Profile → NGO Verification. Our admin team reviews documents and awards a Verified NGO trust badge.',
      },
      {
        heading: 'Can I donate multiple books at once?',
        body: 'Yes! Choose Listing Type → Bulk Bundle when creating a donation to share a full semester set or classroom bundle as one listing.',
      },
    ],
  },
  contact: {
    title: 'Contact & Support',
    subtitle: 'Need help with a listing, handover, or verification?',
    sections: [
      {
        heading: 'In-App Support Chat',
        body: 'Click "Privacy and Support" inside the Chat panel to start a direct support conversation with our moderation team.',
      },
      {
        heading: 'Email Support',
        body: 'Reach us anytime at support@bookbridge.org for NGO partnerships, campus book drives, or safety inquiries.',
      },
    ],
  },
  'safety-tips': {
    title: 'Trust & Safety Tips',
    subtitle: 'Guidelines for safe, respectful book handovers.',
    sections: [
      {
        heading: 'Meet in Public Places',
        body: 'When handing over or picking up books in person, meet at well-lit public locations such as college libraries, metro stations, cafes, or community centers during daytime hours.',
      },
      {
        heading: 'Zero Advance Payments',
        body: 'Books on BookBridge are free donations. Never pay advance fees to strangers. Report any listing requesting money immediately.',
      },
      {
        heading: 'Inspect & Confirm',
        body: 'Check book edition and condition at handover, then confirm completion in Requests & Tracking so both parties build community trust.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How BookBridge handles your account and contact information.',
    sections: [
      {
        heading: 'Contact Privacy',
        body: 'Phone numbers and street addresses are stored solely to facilitate approved book handovers and are never exposed on public browse pages or unapproved requests.',
      },
      {
        heading: 'Media & Security',
        body: 'Uploaded book photos and verification documents are stored securely via Cloudinary. Authentication tokens use httpOnly cookies.',
      },
    ],
  },
  terms: {
    title: 'Terms of Use',
    subtitle: 'Community rules for using BookBridge.',
    sections: [
      {
        heading: 'Non-Commercial Sharing Only',
        body: 'BookBridge may only be used for donating and receiving genuine educational books and notes. Selling, spam, or abusive behavior results in account suspension or ban.',
      },
      {
        heading: 'Listing Accuracy',
        body: 'Donors agree to represent book edition and condition honestly and honor approved requests promptly.',
      },
    ],
  },
};

export default function StaticInfoPage({ pageKey = 'about' }) {
  const page = PAGES[pageKey] || PAGES.about;
  usePageMeta({
    title: page.title,
    description: page.subtitle,
    path: `/${pageKey}`,
  });

  return (
    <AppShell>
      <div className="pt-2 space-y-5 max-w-3xl">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
            {page.title}
          </h1>
          <p className="mt-1 text-sm font-semibold text-brand-muted">{page.subtitle}</p>
        </div>

        <div className="space-y-4">
          {page.sections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5"
            >
              <h2 className="text-base font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                {sec.heading}
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-brand-muted leading-relaxed">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
