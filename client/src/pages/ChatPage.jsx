import RightChatPanel from '../components/chat/RightChatPanel';
import MobileTabBar from '../components/layout/MobileTabBar';

export default function ChatPage() {
  return (
    <div className="min-h-screen bg-brand-panel dark:bg-[#181520]">
      <RightChatPanel fullPage isOpen />
      <MobileTabBar />
    </div>
  );
}
