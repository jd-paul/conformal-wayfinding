from langchain_community.chat_models import ChatOllama
from langchain_openai import ChatOpenAI
from src import config


def get_llm(model_name: str = "llama3", temperature: float = 0.0):
    """
    Instantiates and returns an LLM based on the configured provider.
    Fallback default provider is 'ollama'. Supported providers: 'ollama', 'openrouter', 'deepseek'.
    """
    provider = config.LLM_PROVIDER

    if provider not in ["ollama", "openrouter", "deepseek"]:
        import warnings

        warnings.warn(
            f"Unknown LLM_PROVIDER '{provider}'. Defaulting to 'ollama'.", UserWarning
        )
        provider = "ollama"

    if provider == "openrouter":
        # For OpenRouter, map the default local "llama3" name to a valid OpenRouter model ID
        if model_name == "llama3":
            model_name = "arcee-ai/trinity-large-preview:free"
            # model_name = "google/gemma-3-27b-it:free"

        if not config.OPENROUTER_API_KEY:
            raise ValueError("OPENROUTER_API_KEY environment variable is missing!")

        return ChatOpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=config.OPENROUTER_API_KEY,
            model=model_name,
            temperature=temperature,
            default_headers={
                "HTTP-Referer": "http://localhost",
                "X-Title": "Medical Wayfinding Agent",
            },
        )
    elif provider == "deepseek":
        # For DeepSeek, map the default local "llama3" name to the configured DeepSeek model
        if model_name == "llama3":
            model_name = config.DEEPSEEK_MODEL

        if not config.DEEPSEEK_API_KEY:
            raise ValueError("DEEPSEEK_API_KEY environment variable is missing!")

        return ChatOpenAI(
            base_url=config.DEEPSEEK_BASE_URL,
            api_key=config.DEEPSEEK_API_KEY,
            model=model_name,
            temperature=temperature,
        )
    else:
        # Default to Ollama
        return ChatOllama(model=model_name, temperature=temperature)
