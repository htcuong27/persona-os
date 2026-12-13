import type {
  CopilotProvider,
  CopilotProviderCredentials,
  CopilotRemoteProvider,
  CopilotSettings,
} from '../../types/models';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
export const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';

const LEGACY_MODEL_MIGRATIONS: Record<CopilotRemoteProvider, Readonly<Record<string, string>>> = {
  gemini: {
    'gemini-2.5-flash': DEFAULT_GEMINI_MODEL,
  },
  groq: {
    'llama-3.3-70b-versatile': DEFAULT_GROQ_MODEL,
  },
  'openai-compatible': {},
};

export function migrateLegacyCopilotModel(
  provider: CopilotRemoteProvider,
  model: string,
): string {
  const trimmed = model.trim();
  if (!trimmed) return model;
  return LEGACY_MODEL_MIGRATIONS[provider][trimmed] ?? model;
}

export function isRemoteCopilotProvider(
  provider: CopilotProvider,
): provider is CopilotRemoteProvider {
  return provider === 'gemini' || provider === 'groq' || provider === 'openai-compatible';
}

export function getDefaultProviderCredentials(
  provider: CopilotRemoteProvider,
): CopilotProviderCredentials {
  if (provider === 'gemini') {
    return {
      apiKey: '',
      model: DEFAULT_GEMINI_MODEL,
    };
  }
  if (provider === 'groq') {
    return {
      apiKey: '',
      model: DEFAULT_GROQ_MODEL,
    };
  }
  return {
    apiKey: '',
    model: DEFAULT_OPENAI_MODEL,
    baseUrl: DEFAULT_OPENAI_BASE_URL,
  };
}

export function getProviderCredentials(
  settings: CopilotSettings,
  provider: CopilotRemoteProvider,
): CopilotProviderCredentials {
  const defaults = getDefaultProviderCredentials(provider);
  const stored = settings.providerConfigs?.[provider];
  if (stored) {
    return {
      apiKey: typeof stored.apiKey === 'string' ? stored.apiKey : '',
      model: typeof stored.model === 'string' ? stored.model : defaults.model,
      ...(provider === 'openai-compatible'
        ? {
            baseUrl:
              typeof stored.baseUrl === 'string' ? stored.baseUrl : DEFAULT_OPENAI_BASE_URL,
          }
        : {}),
    };
  }

  if (settings.provider === provider) {
    return {
      apiKey: typeof settings.apiKey === 'string' ? settings.apiKey : '',
      model: typeof settings.model === 'string' ? settings.model : defaults.model,
      ...(provider === 'openai-compatible'
        ? {
            baseUrl:
              typeof settings.baseUrl === 'string' ? settings.baseUrl : DEFAULT_OPENAI_BASE_URL,
          }
        : {}),
    };
  }

  return defaults;
}

export function normalizeCopilotSettings(
  settings: CopilotSettings,
  options?: { trim?: boolean },
): CopilotSettings {
  const shouldTrim = Boolean(options?.trim);
  const clean = (value: string) => (shouldTrim ? value.trim() : value);

  const geminiRaw = getProviderCredentials(settings, 'gemini');
  const groqRaw = getProviderCredentials(settings, 'groq');
  const openaiRaw = getProviderCredentials(settings, 'openai-compatible');

  const geminiModelRaw = migrateLegacyCopilotModel('gemini', geminiRaw.model);
  const groqModelRaw = migrateLegacyCopilotModel('groq', groqRaw.model);
  const openaiModelRaw = migrateLegacyCopilotModel('openai-compatible', openaiRaw.model);

  const gemini: CopilotProviderCredentials = {
    apiKey: clean(geminiRaw.apiKey),
    model: clean(geminiModelRaw) || (shouldTrim ? DEFAULT_GEMINI_MODEL : geminiModelRaw),
  };
  const groq: CopilotProviderCredentials = {
    apiKey: clean(groqRaw.apiKey),
    model: clean(groqModelRaw) || (shouldTrim ? DEFAULT_GROQ_MODEL : groqModelRaw),
  };
  const openai: CopilotProviderCredentials = {
    apiKey: clean(openaiRaw.apiKey),
    model: clean(openaiModelRaw) || (shouldTrim ? DEFAULT_OPENAI_MODEL : openaiModelRaw),
    baseUrl:
      clean(openaiRaw.baseUrl ?? '') ||
      (shouldTrim ? DEFAULT_OPENAI_BASE_URL : (openaiRaw.baseUrl ?? '')),
  };

  const providerConfigs: Record<CopilotRemoteProvider, CopilotProviderCredentials> = {
    gemini,
    groq,
    'openai-compatible': openai,
  };

  if (settings.provider === 'gemini') {
    return {
      provider: 'gemini',
      apiKey: gemini.apiKey,
      model: gemini.model,
      providerConfigs,
    };
  }

  if (settings.provider === 'groq') {
    return {
      provider: 'groq',
      apiKey: groq.apiKey,
      model: groq.model,
      providerConfigs,
    };
  }

  if (settings.provider === 'openai-compatible') {
    return {
      provider: 'openai-compatible',
      apiKey: openai.apiKey,
      model: openai.model,
      baseUrl: openai.baseUrl,
      providerConfigs,
    };
  }

  if (settings.provider === 'qwen35-local') {
    return { provider: 'qwen35-local', apiKey: '', model: 'qwen3.5:4b', providerConfigs };
  }

  if (settings.provider === 'qwen4-local') {
    return { provider: 'qwen4-local', apiKey: '', model: 'qwen4:35b-a3b', providerConfigs };
  }

  return {
    provider: 'offline-heuristic',
    apiKey: '',
    model: DEFAULT_GEMINI_MODEL,
    providerConfigs,
  };
}

export function switchCopilotProvider(
  current: CopilotSettings,
  nextProvider: CopilotProvider,
): CopilotSettings {
  const normalizedCurrent = normalizeCopilotSettings(current);
  const providerConfigs = {
    gemini: getProviderCredentials(normalizedCurrent, 'gemini'),
    groq: getProviderCredentials(normalizedCurrent, 'groq'),
    'openai-compatible': getProviderCredentials(normalizedCurrent, 'openai-compatible'),
  };

  if (nextProvider === 'gemini') {
    return {
      provider: 'gemini',
      apiKey: providerConfigs.gemini.apiKey,
      model: providerConfigs.gemini.model,
      providerConfigs,
    };
  }

  if (nextProvider === 'groq') {
    return {
      provider: 'groq',
      apiKey: providerConfigs.groq.apiKey,
      model: providerConfigs.groq.model,
      providerConfigs,
    };
  }

  if (nextProvider === 'openai-compatible') {
    return {
      provider: 'openai-compatible',
      apiKey: providerConfigs['openai-compatible'].apiKey,
      model: providerConfigs['openai-compatible'].model,
      baseUrl: providerConfigs['openai-compatible'].baseUrl,
      providerConfigs,
    };
  }

  if (nextProvider === 'qwen35-local') {
    return { provider: 'qwen35-local', apiKey: '', model: 'qwen3.5:4b', providerConfigs };
  }

  if (nextProvider === 'qwen4-local') {
    return { provider: 'qwen4-local', apiKey: '', model: 'qwen4:35b-a3b', providerConfigs };
  }

  return {
    provider: 'offline-heuristic',
    apiKey: '',
    model: DEFAULT_GEMINI_MODEL,
    providerConfigs,
  };
}

export function mergeCopilotSettingsPatch(
  current: CopilotSettings,
  patch: Partial<CopilotSettings>,
  options?: { trim?: boolean },
): CopilotSettings {
  const base = normalizeCopilotSettings(current);
  const nextProvider = patch.provider ?? base.provider;

  const providerConfigs: Record<CopilotRemoteProvider, CopilotProviderCredentials> = {
    gemini: {
      ...getProviderCredentials(base, 'gemini'),
      ...(patch.providerConfigs?.gemini ?? {}),
    },
    groq: {
      ...getProviderCredentials(base, 'groq'),
      ...(patch.providerConfigs?.groq ?? {}),
    },
    'openai-compatible': {
      ...getProviderCredentials(base, 'openai-compatible'),
      ...(patch.providerConfigs?.['openai-compatible'] ?? {}),
    },
  };

  if (isRemoteCopilotProvider(nextProvider)) {
    const target = { ...providerConfigs[nextProvider] };
    if (patch.apiKey !== undefined) {
      target.apiKey = patch.apiKey;
    }
    if (patch.model !== undefined) {
      target.model = patch.model;
    }
    if (nextProvider === 'openai-compatible' && patch.baseUrl !== undefined) {
      target.baseUrl = patch.baseUrl;
    }
    providerConfigs[nextProvider] = target;
  }

  return normalizeCopilotSettings(
    {
      provider: nextProvider,
      apiKey: isRemoteCopilotProvider(nextProvider) ? providerConfigs[nextProvider].apiKey : '',
      model: isRemoteCopilotProvider(nextProvider)
        ? providerConfigs[nextProvider].model
        : DEFAULT_GEMINI_MODEL,
      baseUrl:
        nextProvider === 'openai-compatible'
          ? providerConfigs['openai-compatible'].baseUrl
          : undefined,
      providerConfigs,
    },
    options,
  );
}

export function areCopilotSettingsEqual(a: CopilotSettings, b: CopilotSettings): boolean {
  const na = normalizeCopilotSettings(a, { trim: true });
  const nb = normalizeCopilotSettings(b, { trim: true });
  if (na.provider !== nb.provider) return false;
  const ga = getProviderCredentials(na, 'gemini');
  const gb = getProviderCredentials(nb, 'gemini');
  if (ga.apiKey !== gb.apiKey || ga.model !== gb.model) return false;
  const gra = getProviderCredentials(na, 'groq');
  const grb = getProviderCredentials(nb, 'groq');
  if (gra.apiKey !== grb.apiKey || gra.model !== grb.model) return false;
  const oa = getProviderCredentials(na, 'openai-compatible');
  const ob = getProviderCredentials(nb, 'openai-compatible');
  return oa.apiKey === ob.apiKey && oa.model === ob.model && (oa.baseUrl ?? '') === (ob.baseUrl ?? '');
}
