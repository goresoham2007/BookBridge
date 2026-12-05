import { HeartHandshake } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function isRequesterOrNgo(user) {
  if (!user) return false;
  return (
    user.role === 'RECEIVER' ||
    user.role === 'BOTH' ||
    user.profile?.accountKind === 'NGO'
  );
}

/**
 * Displays an optional note exclusively to requesters and NGO accounts
 * letting them know they may voluntarily offer a financial contribution
 * or courier support to donors if they wish.
 */
export default function DonorTipNotice({ isOwnListing = false, compact = false }) {
  const { user } = useAuth();

  if (isOwnListing || !isRequesterOrNgo(user)) {
    return null;
  }

  if (compact) {
    return (
      <div className="rounded-2xl bg-brand-purple-soft/60 dark:bg-brand-purple/15 border border-brand-purple/25 px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
        <HeartHandshake className="h-4 w-4 text-brand-purple-deep dark:text-brand-purple shrink-0 mt-0.5" />
        <p className="font-semibold text-brand-ink dark:text-[#F5EFE7] leading-relaxed">
          <span className="font-extrabold">Optional note for requesters & NGOs:</span>{' '}
          Books here are free, but if you want to give some money or cover courier charges for the donor from your side, you can mention or arrange it directly with them.
        </p>
      </div>
    );
  }

  return (
    <div
      role="note"
      className="rounded-card bg-brand-purple-soft/50 dark:bg-brand-purple/15 border border-brand-purple/25 px-4 py-3.5 flex items-start gap-3"
    >
      <div className="h-9 w-9 rounded-full bg-white dark:bg-[#2A2636] border border-brand-purple/25 flex items-center justify-center shrink-0">
        <HeartHandshake className="h-4.5 w-4.5 text-brand-purple-deep dark:text-brand-purple" />
      </div>
      <div>
        <p className="text-xs font-extrabold text-brand-purple-deep dark:text-[#E5DCFF]">
          Optional Contribution for Requesters & NGOs
        </p>
        <p className="text-xs font-semibold text-brand-ink dark:text-[#F5EFE7] mt-0.5 leading-relaxed">
          All books on BookBridge are shared free of cost — however, if you or your NGO would like to give some money to the donor from your side (such as a thank-you token or courier support), you are completely welcome to coordinate it directly with the donor after approval.
        </p>
      </div>
    </div>
  );
}
