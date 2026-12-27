"use client";

import { useId, useState } from "react";
import { controlClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { finishUpload, prepareUpload } from "@/lib/admin/actions";
import { acceptedTypes, type UploadKind } from "@/lib/validation/produit";

type FileUploadProps = {
  productId: string;
  kind: UploadKind;
  label: string;
  hint: string;
};

type Status =
  | { step: "attente" }
  | { step: "envoi"; percent: number }
  | { step: "fini"; message: string }
  | { step: "erreur"; message: string };

/** fetch ne donne pas l'avancement d'un envoi : on garde XMLHttpRequest. */
function send(
  url: string,
  file: File,
  mimeType: string,
  onProgress: (percent: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", mimeType);
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(Math.floor((loaded / total) * 100));
    request.onload = () =>
      request.status < 300
        ? resolve()
        : reject(new Error(request.responseText));
    request.onerror = () => reject(new Error("Connexion interrompue"));
    request.send(file);
  });
}

export function FileUpload({ productId, kind, label, hint }: FileUploadProps) {
  const id = useId();
  const [status, setStatus] = useState<Status>({ step: "attente" });

  async function upload(file: File) {
    setStatus({ step: "envoi", percent: 0 });
    try {
      const prepared = await prepareUpload({
        productId,
        kind,
        name: file.name,
        size: file.size,
      });
      if (!prepared.ok) {
        return setStatus({ step: "erreur", message: prepared.error });
      }
      await send(prepared.url, file, prepared.mimeType, (percent) =>
        setStatus({ step: "envoi", percent }),
      );
      const { error } = await finishUpload({
        productId,
        kind,
        path: prepared.path,
      });
      setStatus(
        error
          ? { step: "erreur", message: error }
          : { step: "fini", message: `« ${file.name} » est enregistré.` },
      );
    } catch (error) {
      console.error(error);
      setStatus({
        step: "erreur",
        message:
          "L’envoi a échoué. Vérifiez votre connexion et la taille du fichier : 50 Mo au maximum avec l’offre gratuite de Supabase.",
      });
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={acceptedTypes(kind)}
        aria-describedby={`${id}-aide`}
        disabled={status.step === "envoi"}
        className={cn(controlClass, "h-12 py-2.5")}
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          // Vidé à la fin : le même fichier peut être choisi à nouveau.
          void upload(file).finally(() => {
            input.value = "";
          });
        }}
      />
      <p id={`${id}-aide`} className="text-sm text-ink-muted">
        {hint}
      </p>
      {status.step === "envoi" && (
        <div className="space-y-1">
          <progress
            aria-label={`Envoi : ${label}`}
            max={100}
            value={status.percent}
            className="h-2 w-full accent-brand"
          />
          <p className="text-sm">
            {status.percent < 100
              ? `Envoi en cours, ${status.percent} %. Gardez cette page ouverte.`
              : "Vérification du fichier…"}
          </p>
        </div>
      )}
      <div role={status.step === "erreur" ? "alert" : "status"}>
        {(status.step === "fini" || status.step === "erreur") && (
          <p
            className={cn(
              "rounded-2xl p-3 text-sm font-medium wrap-break-word",
              status.step === "fini"
                ? "bg-emerald-100 text-emerald-900"
                : "bg-rose-100 text-rose-900",
            )}
          >
            {status.message}
          </p>
        )}
      </div>
    </div>
  );
}
