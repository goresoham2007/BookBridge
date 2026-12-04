import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getConversationMessages,
  getOrCreateDirectConversation,
  getOrCreateSupportConversation,
  listUserConversations,
  sendChatMessage,
} from '../services/chat.service.js';
import { generateAiChatReply } from '../services/aiChat.service.js';

export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await listUserConversations(req.user.id);
  res.status(200).json({ success: true, data: { conversations } });
});

export const createConversation = asyncHandler(async (req, res) => {
  const conversation = await getOrCreateDirectConversation(req.user.id, req.body);
  res.status(200).json({ success: true, data: { conversation } });
});

export const getSupportConversation = asyncHandler(async (req, res) => {
  const conversation = await getOrCreateSupportConversation(req.user.id);
  res.status(200).json({ success: true, data: { conversation } });
});

export const getMessages = asyncHandler(async (req, res) => {
  const messages = await getConversationMessages(req.params.id, req.user.id, req.query);
  res.status(200).json({ success: true, data: { messages } });
});

export const postMessage = asyncHandler(async (req, res) => {
  const message = await sendChatMessage(
    req.params.id,
    req.user.id,
    req.body,
    req.file,
    req.app.get('io')
  );
  res.status(201).json({ success: true, data: { message } });
});

export const postAiMessage = asyncHandler(async (req, res) => {
  const reply = await generateAiChatReply(req.user, req.body);
  res.status(200).json({ success: true, data: { reply } });
});
