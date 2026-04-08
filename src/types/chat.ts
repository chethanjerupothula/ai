export type FileAttachment = {
  name: string;
  type: string;
  data: string; // base64 data URL
  size: number;
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: string[];
  files?: FileAttachment[];
  fileUrl?: string;
  fileName?: string;
  imageUrl?: string;
  timestamp: Date;
};

export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
};
