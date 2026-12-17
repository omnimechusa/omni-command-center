"""Future provider adapter. OFF; existing ChatGPT Codex is the sole provider."""
def provider(config):
    if config.get('external_provider_enabled'):
        raise RuntimeError('External provider remains OFF. Tom must enroll its key in Key Vault and review a future router implementation.')
    return 'existing-chatgpt-codex'
