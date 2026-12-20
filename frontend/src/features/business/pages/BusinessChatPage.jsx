import {Photo} from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import ChatLayout from "@/layouts/ChatLayout";
import MainLayout from "@/layouts/MainLayout";
import css from "./BusinessChatPage.css?raw";
import { useChat } from "@/features/assistant/hooks/useChat";
import Applications from "@/features/applications/Applications";
import ChatHistory from "@/features/assistant/components/ChatHistory";
import ChatInput from "@/features/assistant/components/ChatInput";
import VoiceTools from "@/features/assistant/components/VoiceTools";
import FloatingAsk from "@/features/assistant/components/FloatingAsk";
import Icon from "@/features/home/components/LandingIcons";
import SamarthMicrophone from "@/components/common/SamarthMicrophone";
import village from "@/assets/images/rural/village.jpg";
export default function BusinessChatPage() {
  const { t } = useLanguage();
  const chat = useChat();
  const { config, back, messages, pick } = chat;
  return (
    <MainLayout voice={chat} title={config.title} css={css} standalone>
      <ChatLayout back={back} config={config}>
        <main className="chat-main">
          <Photo className="chat-landscape" src={village} alt="" />
          <section className="chat-container">
            <div className="context-bar">
              <div className="context-icon" id="contextIcon">
                <Icon name={config.icon} />
              </div>
              <div className="context-text">
                <div className="context-heading" id="contextHeading">
                  {t(config.heading)}
                </div>
                <div className="context-description" id="contextDescription">
                  {config.description}
                </div>
              </div>
            </div>
            <ChatHistory messages={messages}>
              <div className="welcome-message" id="welcomeMessage">
                <div className="welcome-icon">
                  <SamarthMicrophone />
                </div>
                <h2>{t(config.welcome)}</h2>
                <p>
                  {t(
                    "Tell Samarth what you would like to know. You can type your question or use the voice button whenever you prefer.",
                  )}
                </p>
              </div>
            </ChatHistory>
            <div className="chat-actions">
              <div className="quick-questions" id="quickQuestions">
                {back !== "/start-business" && (
                  <Applications messages={messages} fallback={back === "/loan-support" ? "loan" : "scheme"} />
                )}
                {config.questions.map(([label, question]) => (
                  <button
                    key={label}
                    className="quick-question"
                    data-question={question}
                    onClick={() => pick(t(question))}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
              <FloatingAsk path="/business-chat" voice={chat} />
            </div>
            {chat.active && (
              <>
                <small role="status">{t(chat.footer)}</small>
                <VoiceTools voice={chat} />
              </>
            )}
            <ChatInput chat={chat} />
          </section>
        </main>
      </ChatLayout>
    </MainLayout>
  );
}
