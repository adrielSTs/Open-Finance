import { useState } from 'react';
import { Smartphone, Share, X, Copy, Check, MoreVertical, Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'header';
}

export function PWAInstallButton({ variant = 'sidebar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideMode, setGuideMode] = useState<'android' | 'ios' | null>(null);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setGuideMode(isIOS ? 'ios' : 'android');
      }
      return;
    }
    setGuideMode(isIOS ? 'ios' : 'android');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const buttonLabel = isIOS ? 'Instalar no iPhone' : 'Baixar no Android';

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="h-9 px-2.5 xl:px-3 text-xs font-medium text-white bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={buttonLabel}
          title={buttonLabel}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden xl:inline">{buttonLabel}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-black bg-white hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{buttonLabel}</span>
        </button>
      )}

      {guideMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full max-w-sm bg-neutral-950 border border-neutral-800 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-512x512.png"
                  alt="Ícone Open Finance"
                  className="w-12 h-12 rounded-xl border border-neutral-800 object-cover shrink-0"
                />
                <div>
                  <h3 id="pwa-install-title" className="text-base font-semibold text-white">
                    {guideMode === 'ios' ? 'Instalar no iPhone' : 'Baixar no Android'}
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Open Finance · App na tela inicial
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-900 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {guideMode === 'ios' ? (
              <ol className="space-y-2.5 text-xs text-neutral-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-white">1.</span>
                  <span>
                    Abra este app no <strong className="text-white">Safari</strong> e toque em{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      Compartilhar <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                    </span>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-white">2.</span>
                  <span>
                    Role para baixo e toque em{' '}
                    <strong className="text-white">Adicionar à Tela de Início</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-white">3.</span>
                  <span>
                    Confirme em <strong className="text-white">Adicionar</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <div className="space-y-3">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="w-full h-10 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Instalar Agora no Android</span>
                  </button>
                )}

                <ol className="space-y-2.5 text-xs text-neutral-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-semibold text-white">1.</span>
                    <span>
                      Abra o link do app no <strong className="text-white">Google Chrome</strong> do seu celular Android.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-semibold text-white">2.</span>
                    <span>
                      Toque no menu{' '}
                      <MoreVertical className="w-3.5 h-3.5 inline text-white" aria-hidden="true" />{' '}
                      no canto superior direito do navegador.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-semibold text-white">3.</span>
                    <span>
                      Toque em <strong className="text-white">Instalar aplicativo</strong> (ou{' '}
                      <strong className="text-white">Adicionar à tela inicial</strong>).
                    </span>
                  </li>
                </ol>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full h-9 bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-white text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Link copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copiar link para abrir no celular</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideMode(null)}
              className="w-full h-9 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
