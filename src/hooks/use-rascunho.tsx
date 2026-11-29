import { useEffect, useRef, useState } from "react";
import { Save } from "lucide-react";

/**
 * Formulário que se salva sozinho (G4): se a página recarregar, nada do que foi digitado se perde.
 */
export function useRascunho<T extends object>(chave: string, inicial: T) {
  const key = `filazero:rascunho:${chave}`;
  const [valor, setValor] = useState<T>(() => {
    try {
      const salvo = localStorage.getItem(key);
      return salvo ? { ...inicial, ...JSON.parse(salvo) } : inicial;
    } catch {
      return inicial;
    }
  });
  const [salvoEm, setSalvoEm] = useState<string | null>(null);
  const primeiro = useRef(true);
  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    const t = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(valor));
        setSalvoEm(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
      } catch {
        /* sem armazenamento local: segue sem rascunho */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [key, valor]);
  const limpar = () => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* nada */
    }
    setValor(inicial);
    setSalvoEm(null);
  };
  return [valor, setValor, { salvoEm, limpar }] as const;
}

export function RascunhoSalvo({ salvoEm }: { salvoEm: string | null }) {
  if (!salvoEm) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
      <Save className="size-3.5" aria-hidden />
      Rascunho salvo às {salvoEm}
    </p>
  );
}
