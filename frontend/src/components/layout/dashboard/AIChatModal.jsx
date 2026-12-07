
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
    MessageCircle,
    Plus,
    Send,
    Trash2,
    X
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import api from "../../../services/api";
import { getSettings } from "../../../services/settingsService";

import "../../../styles/admin/AIChatModal.css";

const AIChatModal = ({ isOpen, onClose }) => {
    const [conversations, setConversations] = useState([]);
    const [selectedConversationId, setSelectedConversationId] = useState(null);
    const [messages, setMessages] = useState([]);

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [aiEnabled, setAiEnabled] = useState(true);
    const [checkingAISetting, setCheckingAISetting] = useState(true);

    const messagesEndRef = useRef(null);
    const messageInputRef = useRef(null);

    // Load conversation history whenever the modal opens.
    useEffect(() => {
        if (!isOpen) return;

        const loadConversations = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api("/ai/conversations");
                setConversations(response?.conversations || []);
            } catch (err) {
                setError(err.message || "Failed to load conversation history.");
            } finally {
                setLoading(false);
            }
        };

        loadConversations();
    }, [isOpen]);

    // Check whether AI recommendations are enabled.
    useEffect(() => {
        if (!isOpen) return;

        let isMounted = true;

        const checkAISetting = async () => {
            setCheckingAISetting(true);

            try {
                const response = await getSettings();
                const savedSettings = response?.settings ?? response;

                if (isMounted) {
                    setAiEnabled(savedSettings?.enableAI ?? true);
                }
            } catch (err) {
                console.error("Failed to check AI settings:", err);
            } finally {
                if (isMounted) {
                    setCheckingAISetting(false);
                }
            }
        };

        checkAISetting();

        return () => {
            isMounted = false;
        };
    }, [isOpen]);

    // Prevent background scrolling while the modal is open.
    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen]);

    // Load a selected conversation.
    const handleSelectConversation = async (conversationId) => {
        if (loading || sending) return;

        setSelectedConversationId(conversationId);
        setLoading(true);
        setError("");
        setMessages([]);
        setMessage("");

        try {
            const response = await api(`/ai/conversations/${conversationId}`);
            setMessages(response?.conversation?.messages || []);
        } catch (err) {
            setError(err.message || "Failed to load this conversation.");
        } finally {
            setLoading(false);
        }
    };

    // Create a new conversation.
    const handleNewConversation = async () => {
        if (loading || sending || !aiEnabled || checkingAISetting) return;

        setLoading(true);
        setError("");
        setMessages([]);
        setMessage("");
        setSelectedConversationId(null);

        try {
            const response = await api("/ai/conversations", {
                method: "POST",
            });

            const newConversation = response?.conversation || response;

            if (!newConversation?.id) {
                throw new Error("Failed to create a new conversation.");
            }

            setConversations((previous) => [
                newConversation,
                ...previous,
            ]);

            setSelectedConversationId(newConversation.id);
        } catch (err) {
            setError(err.message || "Failed to create a new conversation.");
        } finally {
            setLoading(false);
        }
    };

    // Send a message to ScheduLogic AI.
    const handleSendMessage = async (event) => {
        event.preventDefault();

        const trimmedMessage = message.trim();

        if (
            !trimmedMessage ||
            !selectedConversationId ||
            sending ||
            loading ||
            !aiEnabled ||
            checkingAISetting
        ) {
            return;
        }

        setError("");
        setMessage("");
        setSending(true);

        try {
            const response = await api(
                `/ai/conversations/${selectedConversationId}/messages`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        message: trimmedMessage,
                    }),
                }
            );

            if (!response?.userMessage || !response?.assistantMessage) {
                throw new Error("The AI assistant returned an invalid response.");
            }

            setMessages((previous) => [
                ...previous,
                response.userMessage,
                response.assistantMessage,
            ]);

            setConversations((previous) =>
                previous.map((conversation) =>
                    conversation.id === selectedConversationId
                        ? {
                            ...conversation,
                            title: response.title || conversation.title,
                            updatedAt: new Date().toISOString(),
                        }
                        : conversation
                )
            );
        } catch (err) {
            if (err.status === 403) {
                setAiEnabled(false);
                setMessage("");
                setError("AI chat has been disabled by the administrator.");
            } else {
                setMessage(trimmedMessage);
                setError(err.message || "Failed to send your message.");
            }
        } finally {
            setSending(false);
            messageInputRef.current?.focus();
        }
    };

    // Delete a conversation.
    const handleDeleteConversation = async (conversationId) => {
        if (loading || sending) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this conversation? This action cannot be undone."
        );

        if (!confirmed) return;

        setError("");

        try {
            await api(`/ai/conversations/${conversationId}`, {
                method: "DELETE",
            });

            setConversations((previous) =>
                previous.filter(
                    (conversation) => conversation.id !== conversationId
                )
            );

            if (selectedConversationId === conversationId) {
                setSelectedConversationId(null);
                setMessages([]);
                setMessage("");
            }
        } catch (err) {
            setError(err.message || "Failed to delete this conversation.");
        }
    };

    // Automatically scroll to the latest message.
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, sending]);

    // Close modal using Escape.
    useEffect(() => {
        if (!isOpen) return;

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const selectedConversation = conversations.find(
        (conversation) => conversation.id === selectedConversationId
    );

    return createPortal(
        <div
            className="ai-modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className="ai-chat-modal"
                role="dialog"
                aria-modal="true"
                aria-label="ScheduLogic AI Assistant"
            >
                {/* SIDEBAR */}
                <aside className="ai-chat-sidebar">
                    <div className="ai-chat-sidebar-header">
                        <div className="ai-chat-brand">
                            <div className="ai-chat-brand-icon">
                                <MessageCircle size={20} />
                            </div>

                            <div>
                                <h2>ScheduLogic AI</h2>
                                <span>Academic Assistant</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="ai-chat-close mobile-only"
                            onClick={onClose}
                            aria-label="Close assistant"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <button
                        type="button"
                        className="ai-new-chat-button"
                        onClick={handleNewConversation}
                        disabled={loading || sending || !aiEnabled || checkingAISetting}
                    >
                        <Plus size={18} />
                        <span>New Chat</span>
                    </button>

                    <div className="ai-chat-history">
                        <span className="ai-history-label">
                            RECENT CONVERSATIONS
                        </span>

                        {loading && conversations.length === 0 ? (
                            <div className="ai-history-empty">
                                Loading conversations...
                            </div>
                        ) : conversations.length === 0 ? (
                            <div className="ai-history-empty">
                                No conversations yet.
                            </div>
                        ) : (
                            conversations.map((conversation) => (
                                <div
                                    key={conversation.id}
                                    className={`ai-history-item ${selectedConversationId === conversation.id
                                        ? "active"
                                        : ""
                                        }`}
                                >
                                    <button
                                        type="button"
                                        className="ai-history-select"
                                        onClick={() =>
                                            handleSelectConversation(conversation.id)
                                        }
                                        disabled={loading || sending}
                                    >
                                        <MessageCircle size={16} />

                                        <span>
                                            {conversation.title || "New Chat"}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        className="ai-history-delete"
                                        onClick={() =>
                                            handleDeleteConversation(conversation.id)
                                        }
                                        disabled={loading || sending}
                                        aria-label="Delete conversation"
                                        title="Delete conversation"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="ai-chat-sidebar-footer">
                        <div className="ai-status-indicator" />
                        <span>ScheduLogic AI Assistant</span>
                    </div>
                </aside>

                {/* MAIN CHAT */}
                <main className="ai-chat-main">
                    <header className="ai-chat-header">
                        <div className="ai-chat-header-info">
                            <h3>
                                {selectedConversation?.title || "New Conversation"}
                            </h3>

                            <span>
                                Ask questions about schedules, faculty, and rooms.
                            </span>
                        </div>

                        <button
                            type="button"
                            className="ai-chat-close desktop-only"
                            onClick={onClose}
                            aria-label="Close assistant"
                        >
                            <X size={21} />
                        </button>
                    </header>

                    {/* MESSAGES */}
                    <section className="ai-chat-messages">
                        {!checkingAISetting && !aiEnabled && (
                            <div className="ai-chat-welcome">
                                <div className="ai-welcome-icon">
                                    <MessageCircle size={30} />
                                </div>

                                <h2>AI Recommendations Disabled</h2>

                                <p>
                                    The administrator has temporarily disabled AI-powered
                                    recommendations and chat. You can still view and manage
                                    your existing conversations.
                                </p>
                            </div>
                        )}
                        {checkingAISetting ? (
                            <div className="ai-chat-loading">
                                <div className="ai-loading-spinner" />
                                <span>Checking AI availability...</span>
                            </div>
                        ) : !aiEnabled ? null : loading ? (
                            <div className="ai-chat-loading">
                                <div className="ai-loading-spinner" />
                                <span>Loading conversation...</span>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="ai-chat-welcome">
                                <div className="ai-welcome-icon">
                                    <MessageCircle size={30} />
                                </div>

                                <h2>How can I help you today?</h2>

                                <p>
                                    Ask ScheduLogic AI about your academic
                                    schedules, faculty workloads, room
                                    availability, or scheduling conflicts.
                                </p>

                                <div className="ai-suggestion-list">
                                    {[
                                        "Who has classes today?",
                                        "Are there any scheduling conflicts?",
                                        "Which rooms are available?",
                                    ].map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            type="button"
                                            onClick={() => {
                                                setMessage(suggestion);
                                                messageInputRef.current?.focus();
                                            }}
                                            disabled={!selectedConversationId || sending}
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            messages.map((item) => (
                                <div
                                    key={item.id}
                                    className={`ai-message-row ${item.role === "USER"
                                        ? "user"
                                        : "assistant"
                                        }`}
                                >
                                    {item.role === "ASSISTANT" && (
                                        <div className="ai-message-avatar">
                                            <MessageCircle size={17} />
                                        </div>
                                    )}

                                    <div className="ai-message-bubble">
                                        {item.role === "ASSISTANT" ? (
                                            <div className="ai-chat-markdown">
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                    {item.content}
                                                </ReactMarkdown>
                                            </div>
                                        ) : (
                                            <p>{item.content}</p>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}

                        {sending && (
                            <div className="ai-message-row assistant">
                                <div className="ai-message-avatar">
                                    <MessageCircle size={17} />
                                </div>

                                <div className="ai-message-bubble ai-typing">
                                    <span />
                                    <span />
                                    <span />
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </section>

                    {/* ERROR */}
                    {error && (
                        <div className="ai-chat-error">
                            <span>{error}</span>
                            <button
                                type="button"
                                onClick={() => setError("")}
                                aria-label="Dismiss error"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    )}

                    {/* INPUT */}
                    <form
                        className="ai-chat-input-form"
                        onSubmit={handleSendMessage}
                    >
                        <div className="ai-chat-input-wrapper">
                            <textarea
                                ref={messageInputRef}
                                value={message}
                                onChange={(event) => setMessage(event.target.value)}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" &&
                                        !event.shiftKey
                                    ) {
                                        event.preventDefault();
                                        handleSendMessage(event);
                                    }
                                }}
                                placeholder={
                                    selectedConversationId
                                        ? "Message ScheduLogic AI..."
                                        : "Start a new chat to begin..."
                                }
                                rows={1}
                                disabled={!selectedConversationId || loading || sending}
                            />

                            <button
                                type="submit"
                                className="ai-chat-send-button"
                                disabled={
                                    !aiEnabled ||
                                    checkingAISetting ||
                                    !message.trim() ||
                                    !selectedConversationId ||
                                    loading ||
                                    sending
                                }
                                aria-label="Send message"
                            >
                                <Send size={18} />
                            </button>
                        </div>

                        <span className="ai-chat-input-hint">
                            AI can make mistakes. Verify important scheduling information.
                            <br />
                            Context limit: 6 previous messages. Older messages remain saved
                            but may not be considered when generating responses.
                        </span>
                    </form>
                </main>
            </div>
        </div>,
        document.body
    );
};

export default AIChatModal;
