import os
import sys
from dotenv import load_dotenv
from agent import DidacticAgent

def main():
    # Load environment variables from a .env file if it exists
    load_dotenv()
    
    if not os.environ.get("GEMINI_API_KEY"):
        print("Error: GEMINI_API_KEY environment variable not set.")
        print("Please set it or create a .env file with GEMINI_API_KEY=your_key")
        sys.exit(1)

    print("Initializing Didactic Agent...")
    # Using gemini-3.5-flash as default to prevent free-tier quota exhaustion
    agent = DidacticAgent(model="gemini-3.5-flash")
    print("Agent ready! Start typing your questions. Type 'quit' or 'exit' to stop.")
    print("-" * 50)

    while True:
        try:
            user_input = input("You: ")
            if user_input.lower() in ['quit', 'exit']:
                print("Goodbye!")
                break
            if not user_input.strip():
                continue
            
            print("\nAgent is thinking...")
            response = agent.send_message(user_input)
            print(f"\nAgent: {response}\n")
            
        except KeyboardInterrupt:
            print("\nGoodbye!")
            break
        except Exception as e:
            print(f"\nAn error occurred: {e}")

if __name__ == "__main__":
    main()
