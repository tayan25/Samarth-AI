import { useLayoutEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
export default function ChatHistory({ messages, dashboard = false, children }) {
  const list = useRef();
  useLayoutEffect(() => {
    list.current.scrollTop = messages.length ? list.current.scrollHeight : 0;
  }, [messages]);
  return (
    <div
      ref={list}
      className={dashboard ? "conversation-messages" : "messages"}
      id={dashboard ? "conversationMessages" : "messages"}
    >
      {messages.length
        ? messages.map((message) => (
            <MessageBubble
              key={message.key}
              dashboard={dashboard}
              message={message}
            />
          ))
        : children}
    </div>
  );
}
