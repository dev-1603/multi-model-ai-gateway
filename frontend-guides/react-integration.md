# React Frontend Integration Guide

This guide shows how to integrate the AI Backend API with a React application.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install axios react-query @tanstack/react-query
# or
yarn add axios react-query @tanstack/react-query
```

### 2. API Client Setup

Create `src/services/api.ts`:

```typescript
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3501/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

### 3. Authentication Hook

Create `src/hooks/useAuth.ts`:

```typescript
import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';

interface User {
  id: string;
  email: string;
  name?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      // Verify token and get user profile
      apiClient.get('/auth/profile')
        .then(response => {
          setAuthState({
            user: response.data.data,
            token,
            isLoading: false,
            isAuthenticated: true,
          });
        })
        .catch(() => {
          localStorage.removeItem('authToken');
          setAuthState(prev => ({ ...prev, isLoading: false }));
        });
    } else {
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      const { accessToken, user } = response.data;
      
      localStorage.setItem('authToken', accessToken);
      setAuthState({
        user,
        token: accessToken,
        isLoading: false,
        isAuthenticated: true,
      });
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (email: string, password: string, name?: string) => {
    try {
      const response = await apiClient.post('/auth/register', { 
        email, 
        password, 
        name 
      });
      const { accessToken, user } = response.data;
      
      localStorage.setItem('authToken', accessToken);
      setAuthState({
        user,
        token: accessToken,
        isLoading: false,
        isAuthenticated: true,
      });
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setAuthState({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
    });
  };

  return {
    ...authState,
    login,
    register,
    logout,
  };
};
```

### 4. AI Service Hook

Create `src/hooks/useAI.ts`:

```typescript
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '../services/api';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatCompletionRequest {
  provider: 'openai' | 'anthropic' | 'perplexity' | 'grok' | 'deepthink';
  model?: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  userApiKey?: string;
}

interface ChatResponse {
  response: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  provider: string;
}

export const useAI = () => {
  // Chat completion mutation
  const chatCompletion = useMutation({
    mutationFn: async (request: ChatCompletionRequest): Promise<ChatResponse> => {
      const response = await apiClient.post('/ai/chat', request);
      return response.data;
    },
  });

  // Get available providers
  const { data: providers } = useQuery({
    queryKey: ['ai-providers'],
    queryFn: async () => {
      const response = await apiClient.get('/ai/providers');
      return response.data.data;
    },
  });

  // Get available models for a provider
  const getModels = (provider: string) => {
    return useQuery({
      queryKey: ['ai-models', provider],
      queryFn: async () => {
        const response = await apiClient.get(`/ai/models?provider=${provider}`);
        return response.data.data.models;
      },
      enabled: !!provider,
    });
  };

  // Text embedding
  const createEmbedding = useMutation({
    mutationFn: async (text: string, provider: string = 'openai') => {
      const response = await apiClient.post('/ai/embedding', {
        provider,
        text,
      });
      return response.data;
    },
  });

  return {
    chatCompletion,
    createEmbedding,
    providers,
    getModels,
  };
};
```

### 5. Chat Component

Create `src/components/Chat.tsx`:

```typescript
import React, { useState } from 'react';
import { useAI } from '../hooks/useAI';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const Chat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState('openai');
  const [model, setModel] = useState('gpt-4');
  
  const { chatCompletion, getModels } = useAI();
  const { data: availableModels } = getModels(provider);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');

    try {
      const response = await chatCompletion.mutateAsync({
        provider: provider as any,
        model,
        messages: newMessages,
        maxTokens: 1000,
        temperature: 0.7,
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.response,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-controls">
        <select 
          value={provider} 
          onChange={(e) => setProvider(e.target.value)}
        >
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
          <option value="perplexity">Perplexity</option>
        </select>
        
        <select 
          value={model} 
          onChange={(e) => setModel(e.target.value)}
        >
          {availableModels?.map((m: string) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <strong>{message.role}:</strong> {message.content}
          </div>
        ))}
        
        {chatCompletion.isPending && (
          <div className="message assistant">
            <strong>assistant:</strong> Thinking...
          </div>
        )}
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type your message..."
        />
        <button onClick={handleSend} disabled={chatCompletion.isPending}>
          Send
        </button>
      </div>
    </div>
  );
};
```

### 6. Streaming Chat Component

Create `src/components/StreamingChat.tsx`:

```typescript
import React, { useState, useRef } from 'react';
import { apiClient } from '../services/api';

export const StreamingChat: React.FC = () => {
  const [messages, setMessages] = useState<Array<{role: string, content: string}>>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleStreamingSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsStreaming(true);

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${apiClient.defaults.baseURL}/ai/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify({
          provider: 'openai',
          model: 'gpt-4',
          messages: [...messages, userMessage],
          stream: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error('Streaming request failed');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      let assistantMessage = { role: 'assistant', content: '' };
      setMessages(prev => [...prev, assistantMessage]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.content) {
                  assistantMessage.content += data.content;
                  setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = { ...assistantMessage };
                    return newMessages;
                  });
                }
              } catch (e) {
                // Ignore parsing errors
              }
            }
          }
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Streaming error:', error);
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  return (
    <div className="streaming-chat">
      <div className="messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <strong>{message.role}:</strong> {message.content}
          </div>
        ))}
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleStreamingSend()}
          placeholder="Type your message..."
          disabled={isStreaming}
        />
        {isStreaming ? (
          <button onClick={handleCancel}>Cancel</button>
        ) : (
          <button onClick={handleStreamingSend}>Send</button>
        )}
      </div>
    </div>
  );
};
```

### 7. Notion Integration Component

Create `src/components/NotionIntegration.tsx`:

```typescript
import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '../services/api';

export const NotionIntegration: React.FC = () => {
  const [pageId, setPageId] = useState('');
  const [provider, setProvider] = useState('openai');

  const summarizePage = useMutation({
    mutationFn: async ({ pageId, provider }: { pageId: string, provider: string }) => {
      const response = await apiClient.post('/notion/summarize', {
        pageId,
        provider,
        length: 'medium',
      });
      return response.data;
    },
  });

  const performAITask = useMutation({
    mutationFn: async ({ pageId, task, provider }: { 
      pageId: string, 
      task: string, 
      provider: string 
    }) => {
      const response = await apiClient.post('/notion/ai-task', {
        pageId,
        task,
        provider,
      });
      return response.data;
    },
  });

  const handleSummarize = () => {
    if (pageId) {
      summarizePage.mutate({ pageId, provider });
    }
  };

  const handleAITask = () => {
    const task = prompt('What AI task would you like to perform?');
    if (task && pageId) {
      performAITask.mutate({ pageId, task, provider });
    }
  };

  return (
    <div className="notion-integration">
      <h3>Notion Integration</h3>
      
      <div className="form-group">
        <label>Notion Page ID:</label>
        <input
          type="text"
          value={pageId}
          onChange={(e) => setPageId(e.target.value)}
          placeholder="Enter Notion page ID"
        />
      </div>

      <div className="form-group">
        <label>AI Provider:</label>
        <select value={provider} onChange={(e) => setProvider(e.target.value)}>
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
          <option value="perplexity">Perplexity</option>
        </select>
      </div>

      <div className="actions">
        <button 
          onClick={handleSummarize} 
          disabled={summarizePage.isPending}
        >
          {summarizePage.isPending ? 'Summarizing...' : 'Summarize Page'}
        </button>
        
        <button 
          onClick={handleAITask} 
          disabled={performAITask.isPending}
        >
          {performAITask.isPending ? 'Processing...' : 'AI Task'}
        </button>
      </div>

      {summarizePage.data && (
        <div className="result">
          <h4>Summary:</h4>
          <p>{summarizePage.data.data.summary}</p>
        </div>
      )}

      {performAITask.data && (
        <div className="result">
          <h4>AI Task Result:</h4>
          <p>{performAITask.data.data.result}</p>
        </div>
      )}
    </div>
  );
};
```

### 8. App Component

Create `src/App.tsx`:

```typescript
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from './hooks/useAuth';
import { Chat } from './components/Chat';
import { StreamingChat } from './components/StreamingChat';
import { NotionIntegration } from './components/NotionIntegration';

const queryClient = new QueryClient();

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading, login, register, logout } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <LoginForm onLogin={login} onRegister={register} />;
  }

  return (
    <div className="app">
      <header>
        <h1>AI Backend Demo</h1>
        <button onClick={logout}>Logout</button>
      </header>
      
      <main>
        <div className="tabs">
          <button>Chat</button>
          <button>Streaming Chat</button>
          <button>Notion</button>
        </div>
        
        <div className="content">
          <Chat />
          <StreamingChat />
          <NotionIntegration />
        </div>
      </main>
    </div>
  );
};

const LoginForm: React.FC<{
  onLogin: (email: string, password: string) => Promise<any>;
  onRegister: (email: string, password: string, name?: string) => Promise<any>;
}> = ({ onLogin, onRegister }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        await onLogin(email, password);
      } else {
        await onRegister(email, password, name);
      }
    } catch (error) {
      console.error('Auth error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <h2>{isLogin ? 'Login' : 'Register'}</h2>
      
      {!isLogin && (
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Loading...' : (isLogin ? 'Login' : 'Register')}
      </button>
      
      <button type="button" onClick={() => setIsLogin(!isLogin)}>
        {isLogin ? 'Need an account?' : 'Have an account?'}
      </button>
    </form>
  );
};

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
};

export default App;
```

## 🎨 Styling

Add basic CSS to `src/App.css`:

```css
.app {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.chat-container, .streaming-chat {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 20px;
  margin: 20px 0;
}

.messages {
  height: 400px;
  overflow-y: auto;
  border: 1px solid #eee;
  padding: 10px;
  margin-bottom: 10px;
}

.message {
  margin-bottom: 10px;
  padding: 8px;
  border-radius: 4px;
}

.message.user {
  background-color: #e3f2fd;
  text-align: right;
}

.message.assistant {
  background-color: #f5f5f5;
}

.input-area {
  display: flex;
  gap: 10px;
}

.input-area input {
  flex: 1;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.input-area button {
  padding: 8px 16px;
  background-color: #2196f3;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.input-area button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.auth-form {
  max-width: 400px;
  margin: 50px auto;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 8px;
}

.auth-form input {
  width: 100%;
  padding: 10px;
  margin: 10px 0;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.auth-form button {
  width: 100%;
  padding: 10px;
  margin: 10px 0;
  background-color: #2196f3;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.notion-integration {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 20px;
  margin: 20px 0;
}

.form-group {
  margin: 10px 0;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
}

.form-group input, .form-group select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.actions {
  display: flex;
  gap: 10px;
  margin: 20px 0;
}

.actions button {
  padding: 10px 20px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.result {
  background-color: #f9f9f9;
  padding: 15px;
  border-radius: 4px;
  margin-top: 20px;
}
```

## 🔧 Environment Variables

Create `.env` file:

```env
REACT_APP_API_URL=http://localhost:3501/api/v1
```

## 🚀 Running the Application

```bash
npm start
```

The React app will be available at `http://localhost:3000` and will connect to your AI Backend API running on port 3501.

## 📝 Key Features Demonstrated

1. **Authentication**: Login/register with JWT tokens
2. **AI Chat**: Multi-provider chat completion
3. **Streaming**: Real-time streaming responses
4. **Notion Integration**: AI-powered Notion page processing
5. **Error Handling**: Proper error handling and user feedback
6. **Loading States**: Loading indicators for better UX

This integration provides a complete example of how to consume the AI Backend API from a React application with modern patterns and best practices.
