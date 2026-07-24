export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface ExtractedData {
  concepts: string[];
  flashcards: Flashcard[];
}

