import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Paperclip,
  Send,
  MoreHorizontal,
  X,
  Shield,
  Loader2,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { chatApi } from '../../api/chat.api';
import { getApiErrorMessage } from '../../api/client';

export default function RightChatPanel({
  books: _books = [],
  isOpen = true,
  onClose,
  fullPage = false,
}) {
  const { user } = useAuth();
  const { chatSocket, activeConversationId, setActiveConversationId } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const [chatMode, setChatMode] = useState('ai'); // 'ai' | 'direct'
  const [aiMessages, setAiMessages] = useState([]);
  const [aiThinking, setAiThinking] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [typingUser, setTypingUser] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user) {
      setChatMode('ai');
      setAiMessages([
        {
          id: 'ai-guest-hi',
          role: 'assistant',
          content:
            "Hi there, book explorer! 📚✨ I'm BookBridge AI — your friendly reading buddy. Sign in and let's find free textbooks or share books together!",
        },
      ]);
      return;
    }

    const firstName = user.profile?.fullName?.split(' ')[0] || 'friend';
    setAiMessages([
      {
        id: `ai-welcome-${user.id}`,
        role: 'assistant',
        content: `Yay, welcome ${firstName}! 🎉 Thank you so much for logging in! Ready to hunt down a great textbook, donate a shelf gem, or hear a nerdy book joke? Tap a prompt below or chat with me!`,
        quickReplies: [
          'Surprise me! ✨',
          'Tell me a book joke 😄',
          'How do I donate?',
        ],
      },
    ]);
  }, [user]);

  useEffect(() => {
    if (activeConversationId) {
      setChatMode('direct');
    }
  }, [activeConversationId]);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    try {
      const res = await chatApi.getConversations();
      setConversations(res.data?.conversations || []);
    } catch {
      // Ignore silent background error
    }
  }, [user]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!user || !activeConversationId) return;
    let active = true;
    setLoadingMessages(true);

    chatApi
      .getMessages(activeConversationId)
      .then((res) => {
        if (!active) return;
        setMessages(res.data?.messages || []);
        loadConversations();
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    if (chatSocket) {
      chatSocket.emit('chat:join', activeConversationId);
    }

    return () => {
      active = false;
      if (chatSocket) {
        chatSocket.emit('chat:leave', activeConversationId);
      }
    };
  }, [user, activeConversationId, chatSocket, loadConversations, toast]);

  useEffect(() => {
    if (!chatSocket) return undefined;

    const handleIncomingMessage = (msg) => {
      if (msg.conversationId === activeConversationId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      loadConversations();
    };

    const handleTyping = (payload) => {
      if (payload.conversationId === activeConversationId && payload.userId !== user?.id) {
        setTypingUser(payload.isTyping ? payload.fullName : null);
      }
    };

    chatSocket.on('chat:message', handleIncomingMessage);
    chatSocket.on('chat:typing', handleTyping);
    return () => {
      chatSocket.off('chat:message', handleIncomingMessage);
      chatSocket.off('chat:typing', handleTyping);
    };
  }, [chatSocket, activeConversationId, user?.id, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages, aiThinking, messages, typingUser, chatMode]);

  if (!isOpen && !fullPage) return null;

  const handleOpenSupport = async () => {
    if (!user) {
      navigate('/safety-tips');
      return;
    }
    try {
      const res = await chatApi.getSupportConversation();
      setActiveConversationId(res.data.conversation.id);
      setChatMode('direct');
      loadConversations();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const sendAiPrompt = async (text) => {
    if (!user) {
      toast.info('Please sign in first to chat with BookBridge AI');
      navigate('/login');
      return;
    }
    const cleanText = text.trim();
    if (!cleanText || aiThinking) return;

    const userMsg = { id: `user-${Date.now()}`, role: 'user', content: cleanText };
    const historyPayload = aiMessages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    setAiMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setAiThinking(true);

    try {
      const res = await chatApi.askAi({ message: cleanText, history: historyPayload });
      setAiMessages((prev) => [...prev, res.data.reply]);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'AI assistant could not respond right now'));
    } finally {
      setAiThinking(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info('Please sign in first to chat with BookBridge AI');
      navigate('/login');
      return;
    }

    const text = draft.trim();

    if (chatMode === 'ai') {
      await sendAiPrompt(text);
      return;
    }

    if (!activeConversationId) {
      toast.info('Select a conversation or open Privacy & Support first');
      return;
    }
    if (!text && !selectedImage) return;

    setSending(true);
    try {
      const res = await chatApi.sendMessage(activeConversationId, {
        content: text,
        imageFile: selectedImage || undefined,
      });
      const newMsg = res.data.message;
      setMessages((prev) => (prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]));
      setDraft('');
      setSelectedImage(null);
      chatSocket?.emit('chat:typing', { conversationId: activeConversationId, isTyping: false });
      loadConversations();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const activeConvObj = conversations.find((c) => c.id === activeConversationId);
  const unreadDirectTotal = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  return (
    <aside
      aria-label="BookBridge AI and member chat panel"
      className={
        fullPage
          ? 'flex flex-col h-[calc(100vh-4rem)] bg-brand-panel dark:bg-[#181520]'
          : 'flex flex-col w-full sm:w-[340px] xl:w-[356px] shrink-0 bg-brand-panel dark:bg-[#181520] border-l border-brand-border dark:border-[#2E293B] h-full'
      }
    >
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {user && chatMode === 'direct' && activeConversationId && (
            <button
              type="button"
              onClick={() => setActiveConversationId(null)}
              aria-label="Back to conversations"
              className="h-8 w-8 rounded-full bg-white dark:bg-[#2A2636] border border-brand-border flex items-center justify-center text-brand-ink dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <h2 className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7] truncate flex items-center gap-1.5">
            {chatMode === 'ai' ? (
              <>
                <Sparkles className="h-4 w-4 text-brand-purple" />
                BookBridge AI
              </>
            ) : activeConvObj ? (
              activeConvObj.type === 'SUPPORT' ? (
                'Privacy & Support'
              ) : (
                activeConvObj.otherUser?.profile?.fullName || 'Chat'
              )
            ) : (
              'Messages'
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/chat"
            title="Expand chat"
            className="h-9 w-9 rounded-full bg-white dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] flex items-center justify-center text-brand-muted hover:text-brand-ink shadow-card"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat panel"
              className="h-9 w-9 rounded-full bg-white dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] flex items-center justify-center text-brand-muted hover:text-brand-ink shadow-card"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {user && (
        <div className="px-4 pb-2 flex gap-2">
          <button
            type="button"
            onClick={() => setChatMode('ai')}
            className={`flex-1 rounded-full py-1.5 text-xs font-extrabold transition ${
              chatMode === 'ai'
                ? 'bg-brand-purple text-white shadow-card'
                : 'bg-white dark:bg-[#252131] text-brand-muted border border-brand-border dark:border-[#3A3548]'
            }`}
          >
            AI Assistant
          </button>
          <button
            type="button"
            onClick={() => setChatMode('direct')}
            className={`flex-1 rounded-full py-1.5 text-xs font-extrabold transition ${
              chatMode === 'direct'
                ? 'bg-brand-purple text-white shadow-card'
                : 'bg-white dark:bg-[#252131] text-brand-muted border border-brand-border dark:border-[#3A3548]'
            }`}
          >
            Direct Chats{unreadDirectTotal > 0 ? ` (${unreadDirectTotal})` : ''}
          </button>
        </div>
      )}

      {(!user || (chatMode === 'direct' && !activeConversationId)) && (
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={handleOpenSupport}
            className="w-full text-left flex items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#252131] px-4 py-3 border border-brand-border dark:border-[#3A3548] shadow-card hover:border-brand-purple transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-8 w-8 rounded-full bg-brand-purple-soft text-brand-purple-deep flex items-center justify-center shrink-0">
                <Shield className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-brand-ink dark:text-[#F5EFE7] truncate">
                  Privacy and Support
                </p>
                <p className="text-[11px] font-semibold text-brand-muted truncate">
                  Get Immediate Support
                </p>
              </div>
            </div>
            <span className="h-7 w-7 rounded-full bg-brand-shell dark:bg-[#2E293B] flex items-center justify-center text-brand-muted shrink-0">
              <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-chat-pattern">
        {chatMode === 'ai' ? (
          <>
            {aiMessages.map((msg, idx) => {
              const isMe = msg.role === 'user';
              const isLatest = idx === aiMessages.length - 1;
              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] px-4 py-2.5 text-xs font-semibold leading-relaxed ${
                      isMe
                        ? 'bg-brand-purple text-white rounded-2xl rounded-br-sm shadow-card'
                        : 'bg-white dark:bg-[#252131] text-brand-ink dark:text-[#F5EFE7] rounded-2xl rounded-bl-sm shadow-card border border-brand-border dark:border-[#3A3548]'
                    }`}
                  >
                    <p>{msg.content}</p>

                    {!user && (
                      <Link
                        to="/login"
                        className="mt-2.5 inline-flex rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-4 py-1.5 text-[11px] transition"
                      >
                        Sign in to chat
                      </Link>
                    )}

                    {Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {msg.suggestions.map((book) => (
                          <Link
                            key={book.id || book.slug}
                            to={`/books/${book.slug || book.id}`}
                            className="block rounded-xl bg-brand-shell dark:bg-[#1E1A29] p-1.5 border border-brand-border dark:border-[#3A3548] hover:border-brand-coral transition"
                          >
                            {book.coverUrl && (
                              <img
                                src={book.coverUrl}
                                alt={book.title}
                                className="h-16 w-full rounded-lg object-cover"
                              />
                            )}
                            <p className="mt-1 text-[10px] font-bold text-brand-ink dark:text-[#F5EFE7] line-clamp-1">
                              {book.title}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {user && !isMe && isLatest && Array.isArray(msg.quickReplies) && msg.quickReplies.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                      {msg.quickReplies.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => sendAiPrompt(chip)}
                          disabled={aiThinking}
                          className="rounded-full bg-white/95 dark:bg-[#252131] border border-brand-purple/30 hover:border-brand-coral text-brand-purple-deep dark:text-[#E5E0FF] px-3 py-1 text-[11px] font-bold shadow-sm transition"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {aiThinking && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-white dark:bg-[#252131] px-4 py-2.5 text-xs font-bold text-brand-muted shadow-card border border-brand-border dark:border-[#3A3548] inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-purple" />
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        ) : !activeConversationId ? (
          conversations.length === 0 ? (
            <div className="rounded-card bg-white/90 dark:bg-[#252131] p-6 text-center border border-brand-border dark:border-[#3A3548]">
              <MessageSquare className="h-7 w-7 text-brand-purple mx-auto mb-2" />
              <p className="text-xs font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                No direct chats yet
              </p>
              <p className="text-[11px] font-semibold text-brand-muted mt-1">
                Tap "Message Donor" on any book or use Privacy & Support above.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveConversationId(conv.id)}
                  className="w-full text-left rounded-2xl bg-white dark:bg-[#252131] p-3 border border-brand-border dark:border-[#3A3548] shadow-card hover:border-brand-coral transition flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={
                        conv.otherUser?.profile?.avatarUrl ||
                        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
                          conv.otherUser?.profile?.fullName || 'Support'
                        )}`
                      }
                      alt=""
                      className="h-9 w-9 rounded-full object-cover border border-brand-border shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-brand-ink dark:text-[#F5EFE7] truncate">
                        {conv.type === 'SUPPORT'
                          ? 'Privacy & Support'
                          : conv.otherUser?.profile?.fullName || 'Member'}
                      </p>
                      <p className="text-[11px] font-semibold text-brand-muted truncate">
                        {conv.lastMessagePreview || conv.book?.title || 'Open thread'}
                      </p>
                    </div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-coral text-white text-[10px] font-extrabold flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )
        ) : loadingMessages ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isMe = msg.senderId === user.id;
              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] px-4 py-2.5 text-xs font-semibold leading-relaxed ${
                      isMe
                        ? 'bg-brand-purple text-white rounded-2xl rounded-br-sm shadow-card'
                        : 'bg-white dark:bg-[#252131] text-brand-ink dark:text-[#F5EFE7] rounded-2xl rounded-bl-sm shadow-card border border-brand-border dark:border-[#3A3548]'
                    }`}
                  >
                    {msg.content && <p>{msg.content}</p>}

                    {msg.attachmentUrl && (
                      <img
                        src={msg.attachmentUrl}
                        alt="Chat attachment"
                        className="mt-1.5 rounded-xl max-h-44 object-cover"
                      />
                    )}

                    {msg.suggestedBook && (
                      <Link
                        to={`/books/${msg.suggestedBook.slug || msg.suggestedBook.id}`}
                        className="mt-2 flex items-center gap-2 rounded-xl bg-brand-shell dark:bg-[#1E1A29] p-2 border border-brand-border dark:border-[#3A3548]"
                      >
                        {msg.suggestedBook.images?.[0]?.url && (
                          <img
                            src={msg.suggestedBook.images[0].url}
                            alt={msg.suggestedBook.title}
                            className="h-12 w-9 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold text-brand-ink dark:text-white truncate">
                            {msg.suggestedBook.title}
                          </p>
                          <p className="text-[10px] font-semibold text-brand-muted truncate">
                            {msg.suggestedBook.city}
                          </p>
                        </div>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
            {typingUser && (
              <p className="text-[11px] font-bold text-brand-muted italic">{typingUser} is typing...</p>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="p-3.5 bg-brand-panel dark:bg-[#181520] border-t border-brand-border dark:border-[#2E293B]"
      >
        {chatMode === 'direct' && selectedImage && (
          <div className="mb-2 flex items-center justify-between rounded-xl bg-white dark:bg-[#252131] px-3 py-1.5 text-[11px] font-bold">
            <span className="truncate">{selectedImage.name}</span>
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="text-brand-coral ml-2"
            >
              Remove
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 rounded-full bg-white dark:bg-[#252131] border border-brand-border dark:border-[#3A3548] pl-3 pr-1.5 py-1.5 shadow-card">
          {chatMode === 'direct' && (
            <label
              title="Attach book photo"
              className="h-8 w-8 rounded-full flex items-center justify-center text-brand-muted hover:text-brand-ink cursor-pointer"
            >
              <Paperclip className="h-4 w-4" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSelectedImage(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
          )}
          <input
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (chatMode === 'direct' && chatSocket && activeConversationId) {
                chatSocket.emit('chat:typing', {
                  conversationId: activeConversationId,
                  isTyping: Boolean(e.target.value),
                });
              }
            }}
            placeholder={
              !user
                ? 'Sign in to chat with BookBridge AI...'
                : chatMode === 'ai'
                ? 'Ask BookBridge AI...'
                : activeConversationId
                ? 'Write a message...'
                : 'Select a chat above...'
            }
            aria-label="Write a message"
            className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-brand-ink dark:text-[#F5EFE7] placeholder:text-brand-muted focus:outline-none pl-1"
          />
          <button
            type="submit"
            disabled={sending || aiThinking}
            aria-label="Send message"
            className="h-9 w-9 rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white flex items-center justify-center shrink-0 shadow-card transition disabled:opacity-60"
          >
            {sending || aiThinking ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </aside>
  );
}
