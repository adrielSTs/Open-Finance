import { useState } from 'react';
import { Download, Smartphone, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'header';
}

export function PWAInstallButton({ variant = 'sidebar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="h-9 px-3 text-xs font-medium text-white bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Instalar aplicativo no dispositivo"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Instalar App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-white bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isIOS ? 'Instalar no iPhone' : 'Instalar Aplicativo'}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-sm bg-neutral-950 border border-neutral-800 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-512x512.png"
                  alt="Ícone Open Finance"
                  className="w-11 h-11 rounded-xl border border-neutral-800 object-cover shrink-0"
                />
                <div>
                  <h3 id="ios-install-title" className="text-base font-semibold text-white">
                    Instalar Open Finance
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Adicionar à tela inicial do iPhone / iPad
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-900 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs text-neutral-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-white">1.</span>
                <span>
                  Toque no botão{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-white">
                    Compartilhar <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                  </span>{' '}
                  na barra do Safari.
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
                  Confirme tocando em <strong className="text-white">Adicionar</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-9 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
