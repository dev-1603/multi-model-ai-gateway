# Vue.js Frontend Integration Guide

This guide shows how to integrate the AI Backend API with a Vue.js application using Composition API and TypeScript.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install axios @vueuse/core
# or
yarn add axios @vueuse/core
```

### 2. API Client Setup

Create `src/services/api.ts`:

```typescript
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3501/api/v1';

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

### 3. Authentication Composable

Create `src/composables/useAuth.ts`:

```typescript
import { ref, computed } from 'vue';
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
}

export const useAuth = () => {
  const authState = ref<AuthState>({
    user: null,
    token: null,
    isLoading: true,
  });

  const isAuthenticated = computed(() => !!authState.value.token);

  const initializeAuth = async () => {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        const response = await apiClient.get('/auth/profile');
        authState.value = {
          user: response.data.data,
          token,
          isLoading: false,
        };
      } catch (error) {
        localStorage.removeItem('authToken');
        authState.value = {
          user: null,
          token: null,
          isLoading: false,
        };
      }
    } else {
      authState.value = {
        user: null,
        token: null,
        isLoading: false,
      };
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      const { accessToken, user } = response.data;
      
      localStorage.setItem('authToken', accessToken);
      authState.value = {
        user,
        token: accessToken,
        isLoading: false,
      };
      
      return { success: true };
    } catch (error: any) {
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
      authState.value = {
        user,
        token: accessToken,
        isLoading: false,
      };
      
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    authState.value = {
      user: null,
      token: null,
      isLoading: false,
    };
  };

  return {
    authState: readonly(authState),
    isAuthenticated,
    initializeAuth,
    login,
    register,
    logout,
  };
};
```

### 4. AI Service Composable

Create `src/composables/useAI.ts`:

```typescript
import { ref, computed } from 'vue';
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
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const providers = ref<string[]>([]);
  const models = ref<Record<string, string[]>>({});

  const loadProviders = async () => {
    try {
      const response = await apiClient.get('/ai/providers');
      providers.value = response.data.data;
    } catch (err: any) {
      error.value = err.message;
    }
  };

  const loadModels = async (provider: string) => {
    try {
      const response = await apiClient.get(`/ai/models?provider=${provider}`);
      models.value[provider] = response.data.data.models;
    } catch (err: any) {
      error.value = err.message;
    }
  };

  const chatCompletion = async (request: ChatCompletionRequest): Promise<ChatResponse> => {
    isLoading.value = true;
    error.value = null;
    
    try {
      const response = await apiClient.post('/ai/chat', request);
      return response.data;
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const createEmbedding = async (text: string, provider: string = 'openai') => {
    isLoading.value = true;
    error.value = null;
    
    try {
      const response = await apiClient.post('/ai/embedding', {
        provider,
        text,
      });
      return response.data;
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    isLoading: readonly(isLoading),
    error: readonly(error),
    providers: readonly(providers),
    models: readonly(models),
    loadProviders,
    loadModels,
    chatCompletion,
    createEmbedding,
  };
};
```

### 5. Chat Component

Create `src/components/Chat.vue`:

```vue
<template>
  <div class="chat-container">
    <div class="chat-controls">
      <select v-model="selectedProvider" @change="loadModelsForProvider">
        <option value="">Select Provider</option>
        <option v-for="provider in providers" :key="provider" :value="provider">
          {{ provider }}
        </option>
      </select>
      
      <select v-model="selectedModel" :disabled="!selectedProvider">
        <option value="">Select Model</option>
        <option v-for="model in availableModels" :key="model" :value="model">
          {{ model }}
        </option>
      </select>
    </div>

    <div class="messages" ref="messagesContainer">
      <div 
        v-for="(message, index) in messages" 
        :key="index" 
        :class="['message', message.role]"
      >
        <strong>{{ message.role }}:</strong> {{ message.content }}
      </div>
      
      <div v-if="isLoading" class="message assistant">
        <strong>assistant:</strong> Thinking...
      </div>
    </div>

    <div class="input-area">
      <input
        v-model="input"
        type="text"
        placeholder="Type your message..."
        @keyup.enter="handleSend"
        :disabled="isLoading"
      />
      <button @click="handleSend" :disabled="isLoading || !input.trim()">
        Send
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import { useAI } from '../composables/useAI';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const { 
  isLoading, 
  error, 
  providers, 
  models, 
  loadProviders, 
  loadModels, 
  chatCompletion 
} = useAI();

const messages = ref<Message[]>([]);
const input = ref('');
const selectedProvider = ref('');
const selectedModel = ref('');
const messagesContainer = ref<HTMLElement>();

const availableModels = computed(() => {
  return selectedProvider.value ? models.value[selectedProvider.value] || [] : [];
});

const loadModelsForProvider = () => {
  if (selectedProvider.value) {
    loadModels(selectedProvider.value);
    selectedModel.value = '';
  }
};

const handleSend = async () => {
  if (!input.value.trim() || isLoading.value) return;

  const userMessage: Message = { role: 'user', content: input.value };
  messages.value.push(userMessage);
  const currentInput = input.value;
  input.value = '';

  try {
    const response = await chatCompletion({
      provider: selectedProvider.value as any,
      model: selectedModel.value,
      messages: [...messages.value],
      maxTokens: 1000,
      temperature: 0.7,
    });

    const assistantMessage: Message = {
      role: 'assistant',
      content: response.response,
    };

    messages.value.push(assistantMessage);
  } catch (err) {
    console.error('Chat error:', err);
    // Restore input on error
    input.value = currentInput;
  }

  // Scroll to bottom
  await nextTick();
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
  }
};

onMounted(() => {
  loadProviders();
});
</script>

<style scoped>
.chat-container {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 20px;
  margin: 20px 0;
}

.chat-controls {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.chat-controls select {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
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
</style>
```

### 6. Streaming Chat Component

Create `src/components/StreamingChat.vue`:

```vue
<template>
  <div class="streaming-chat">
    <div class="messages" ref="messagesContainer">
      <div 
        v-for="(message, index) in messages" 
        :key="index" 
        :class="['message', message.role]"
      >
        <strong>{{ message.role }}:</strong> {{ message.content }}
      </div>
    </div>

    <div class="input-area">
      <input
        v-model="input"
        type="text"
        placeholder="Type your message..."
        @keyup.enter="handleStreamingSend"
        :disabled="isStreaming"
      />
      <button 
        @click="isStreaming ? handleCancel() : handleStreamingSend()" 
        :disabled="!input.trim() && !isStreaming"
      >
        {{ isStreaming ? 'Cancel' : 'Send' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { apiClient } from '../services/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const messages = ref<Message[]>([]);
const input = ref('');
const isStreaming = ref(false);
const abortController = ref<AbortController | null>(null);
const messagesContainer = ref<HTMLElement>();

const handleStreamingSend = async () => {
  if (!input.value.trim() || isStreaming.value) return;

  const userMessage: Message = { role: 'user', content: input.value };
  messages.value.push(userMessage);
  const currentInput = input.value;
  input.value = '';
  isStreaming.value = true;

  // Create abort controller for cancellation
  abortController.value = new AbortController();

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
        messages: [...messages.value],
        stream: true,
      }),
      signal: abortController.value.signal,
    });

    if (!response.ok) {
      throw new Error('Streaming request failed');
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    let assistantMessage: Message = { role: 'assistant', content: '' };
    messages.value.push(assistantMessage);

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
                // Trigger reactivity
                messages.value = [...messages.value];
                
                // Scroll to bottom
                await nextTick();
                if (messagesContainer.value) {
                  messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
                }
              }
            } catch (e) {
              // Ignore parsing errors
            }
          }
        }
      }
    }
  } catch (error: any) {
    if (error.name !== 'AbortError') {
      console.error('Streaming error:', error);
      // Restore input on error
      input.value = currentInput;
    }
  } finally {
    isStreaming.value = false;
    abortController.value = null;
  }
};

const handleCancel = () => {
  if (abortController.value) {
    abortController.value.abort();
  }
};
</script>

<style scoped>
.streaming-chat {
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
</style>
```

### 7. Notion Integration Component

Create `src/components/NotionIntegration.vue`:

```vue
<template>
  <div class="notion-integration">
    <h3>Notion Integration</h3>
    
    <div class="form-group">
      <label>Notion Page ID:</label>
      <input
        v-model="pageId"
        type="text"
        placeholder="Enter Notion page ID"
      />
    </div>

    <div class="form-group">
      <label>AI Provider:</label>
      <select v-model="provider">
        <option value="openai">OpenAI</option>
        <option value="anthropic">Anthropic</option>
        <option value="perplexity">Perplexity</option>
      </select>
    </div>

    <div class="actions">
      <button 
        @click="handleSummarize" 
        :disabled="isSummarizing || !pageId"
      >
        {{ isSummarizing ? 'Summarizing...' : 'Summarize Page' }}
      </button>
      
      <button 
        @click="handleAITask" 
        :disabled="isPerformingTask || !pageId"
      >
        {{ isPerformingTask ? 'Processing...' : 'AI Task' }}
      </button>
    </div>

    <div v-if="summaryResult" class="result">
      <h4>Summary:</h4>
      <p>{{ summaryResult.summary }}</p>
    </div>

    <div v-if="taskResult" class="result">
      <h4>AI Task Result:</h4>
      <p>{{ taskResult.result }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { apiClient } from '../services/api';

const pageId = ref('');
const provider = ref('openai');
const isSummarizing = ref(false);
const isPerformingTask = ref(false);
const summaryResult = ref<any>(null);
const taskResult = ref<any>(null);

const handleSummarize = async () => {
  if (!pageId.value) return;
  
  isSummarizing.value = true;
  summaryResult.value = null;
  
  try {
    const response = await apiClient.post('/notion/summarize', {
      pageId: pageId.value,
      provider: provider.value,
      length: 'medium',
    });
    summaryResult.value = response.data.data;
  } catch (error) {
    console.error('Summarization error:', error);
  } finally {
    isSummarizing.value = false;
  }
};

const handleAITask = async () => {
  if (!pageId.value) return;
  
  const task = prompt('What AI task would you like to perform?');
  if (!task) return;
  
  isPerformingTask.value = true;
  taskResult.value = null;
  
  try {
    const response = await apiClient.post('/notion/ai-task', {
      pageId: pageId.value,
      task,
      provider: provider.value,
    });
    taskResult.value = response.data.data;
  } catch (error) {
    console.error('AI task error:', error);
  } finally {
    isPerformingTask.value = false;
  }
};
</script>

<style scoped>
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

.actions button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.result {
  background-color: #f9f9f9;
  padding: 15px;
  border-radius: 4px;
  margin-top: 20px;
}
</style>
```

### 8. App Component

Create `src/App.vue`:

```vue
<template>
  <div id="app">
    <div v-if="authState.isLoading" class="loading">
      Loading...
    </div>
    
    <div v-else-if="!isAuthenticated" class="auth-container">
      <AuthForm 
        :is-login="isLogin" 
        @login="handleLogin" 
        @register="handleRegister"
        @toggle-mode="isLogin = !isLogin"
      />
    </div>
    
    <div v-else class="app">
      <header class="app-header">
        <h1>AI Backend Demo</h1>
        <button @click="logout" class="logout-btn">Logout</button>
      </header>
      
      <main class="app-main">
        <div class="tabs">
          <button 
            v-for="tab in tabs" 
            :key="tab.id"
            :class="{ active: activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            {{ tab.name }}
          </button>
        </div>
        
        <div class="content">
          <Chat v-if="activeTab === 'chat'" />
          <StreamingChat v-if="activeTab === 'streaming'" />
          <NotionIntegration v-if="activeTab === 'notion'" />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuth } from './composables/useAuth';
import Chat from './components/Chat.vue';
import StreamingChat from './components/StreamingChat.vue';
import NotionIntegration from './components/NotionIntegration.vue';
import AuthForm from './components/AuthForm.vue';

const { authState, isAuthenticated, initializeAuth, login, register, logout } = useAuth();

const isLogin = ref(true);
const activeTab = ref('chat');

const tabs = [
  { id: 'chat', name: 'Chat' },
  { id: 'streaming', name: 'Streaming Chat' },
  { id: 'notion', name: 'Notion' },
];

const handleLogin = async (email: string, password: string) => {
  const result = await login(email, password);
  if (!result.success) {
    alert(result.error);
  }
};

const handleRegister = async (email: string, password: string, name?: string) => {
  const result = await register(email, password, name);
  if (!result.success) {
    alert(result.error);
  }
};

onMounted(() => {
  initializeAuth();
});
</script>

<style>
#app {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.loading {
  text-align: center;
  padding: 50px;
  font-size: 18px;
}

.auth-container {
  max-width: 400px;
  margin: 50px auto;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #eee;
}

.logout-btn {
  padding: 8px 16px;
  background-color: #f44336;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.tabs button {
  padding: 10px 20px;
  border: 1px solid #ddd;
  background-color: white;
  cursor: pointer;
  border-radius: 4px 4px 0 0;
}

.tabs button.active {
  background-color: #2196f3;
  color: white;
  border-color: #2196f3;
}

.content {
  border: 1px solid #ddd;
  border-radius: 0 4px 4px 4px;
  padding: 20px;
}
</style>
```

### 9. Auth Form Component

Create `src/components/AuthForm.vue`:

```vue
<template>
  <form @submit.prevent="handleSubmit" class="auth-form">
    <h2>{{ isLogin ? 'Login' : 'Register' }}</h2>
    
    <div v-if="!isLogin" class="form-group">
      <input
        v-model="name"
        type="text"
        placeholder="Name"
        required
      />
    </div>
    
    <div class="form-group">
      <input
        v-model="email"
        type="email"
        placeholder="Email"
        required
      />
    </div>
    
    <div class="form-group">
      <input
        v-model="password"
        type="password"
        placeholder="Password"
        required
      />
    </div>
    
    <button type="submit" :disabled="isLoading">
      {{ isLoading ? 'Loading...' : (isLogin ? 'Login' : 'Register') }}
    </button>
    
    <button type="button" @click="$emit('toggle-mode')" class="toggle-btn">
      {{ isLogin ? 'Need an account?' : 'Have an account?' }}
    </button>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue';

interface Props {
  isLogin: boolean;
}

interface Emits {
  (e: 'login', email: string, password: string): void;
  (e: 'register', email: string, password: string, name?: string): void;
  (e: 'toggle-mode'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const email = ref('');
const password = ref('');
const name = ref('');
const isLoading = ref(false);

const handleSubmit = async () => {
  isLoading.value = true;
  
  try {
    if (props.isLogin) {
      emit('login', email.value, password.value);
    } else {
      emit('register', email.value, password.value, name.value);
    }
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped>
.auth-form {
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 8px;
}

.auth-form h2 {
  text-align: center;
  margin-bottom: 20px;
}

.form-group {
  margin: 10px 0;
}

.form-group input {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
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

.auth-form button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.toggle-btn {
  background-color: transparent !important;
  color: #2196f3 !important;
  border: 1px solid #2196f3 !important;
}
</style>
```

## 🔧 Environment Variables

Create `.env` file:

```env
VITE_API_URL=http://localhost:3501/api/v1
```

## 🚀 Running the Application

```bash
npm run dev
```

The Vue app will be available at `http://localhost:5173` and will connect to your AI Backend API running on port 3501.

## 📝 Key Features Demonstrated

1. **Vue 3 Composition API**: Modern Vue.js patterns with TypeScript
2. **Reactive State Management**: Using Vue's reactivity system
3. **Authentication**: JWT-based auth with composables
4. **AI Chat**: Multi-provider chat completion
5. **Streaming**: Real-time streaming responses
6. **Notion Integration**: AI-powered Notion page processing
7. **Error Handling**: Proper error handling and user feedback
8. **Loading States**: Loading indicators for better UX

This integration provides a complete example of how to consume the AI Backend API from a Vue.js application using modern patterns and best practices.
