const express = require("express");

const {
    getDashboardAnalysis,
    chatWithAI,
    createConversation,
    getConversations,
    getConversation,
    deleteConversation,
    sendConversationMessage,
} = require("../controllers/aiController");

const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const router = express.Router();

// All AI endpoints require authentication.
router.use(authenticate);

router.get(
    "/dashboard-analysis",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getDashboardAnalysis
);

router.post(
    "/chat",
    authorize("ADMIN", "PROGRAM_HEAD"),
    chatWithAI
);

// ============================================================
// AI CONVERSATIONS
// ============================================================

// Create a new conversation.
router.post("/conversations", createConversation);

// Get the authenticated user's conversation history.
router.get("/conversations", getConversations);

// Get one conversation and its messages.
router.get("/conversations/:id", getConversation);

// Delete a conversation.
router.delete("/conversations/:id", deleteConversation);

// Send a message to an existing conversation.
router.post(
    "/conversations/:id/messages",
    sendConversationMessage
);

module.exports = router;