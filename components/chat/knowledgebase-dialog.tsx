"use client";

import { BookOpenIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fetcher } from "@/lib/utils";

type KBItem = {
  id: string;
  fileName: string;
  fileType: string;
  createdAt: string;
};

export function KnowledgebaseDialog() {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data,
    error,
    mutate,
  } = useSWR<{ knowledgebases: KBItem[] }>(
    open
      ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/knowledgebase`
      : null,
    fetcher
  );

  const kbs = data?.knowledgebases ?? [];

  const handleUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/knowledgebase`,
          { method: "POST", body: formData }
        );

        if (res.ok) {
          mutate();
        }
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [mutate]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await fetch(
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/knowledgebase?id=${id}`,
        { method: "DELETE" }
      );
      mutate();
    },
    [mutate]
  );

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button
          className="h-7 w-7 rounded-lg border border-border/40 p-1 text-foreground transition-colors hover:border-border"
          data-testid="knowledgebase-button"
          title="Knowledge Base"
          variant="ghost"
        >
          <BookOpenIcon size={14} />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Knowledge Base</DialogTitle>
          <DialogDescription>
            Upload documents for the AI to reference when answering questions.
            Supported: .txt, .md, .csv files
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <input
              accept=".txt,.md,.csv,.json,.html,.xml,.yaml,.yml"
              className="hidden"
              onChange={handleUpload}
              ref={fileInputRef}
              type="file"
            />
            <Button
              className="gap-2"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
            >
              <UploadIcon size={14} />
              {uploading ? "Uploading..." : "Upload Document"}
            </Button>
          </div>

          {error && (
            <p className="text-sm text-red-500">Failed to load knowledge base</p>
          )}

          {kbs.length === 0 && !error && (
            <p className="text-sm text-muted-foreground">
              No documents uploaded yet.
            </p>
          )}

          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
            {kbs.map((kb) => (
              <div
                className="flex items-center gap-2 rounded-lg border border-border/40 px-3 py-2 text-sm"
                key={kb.id}
              >
                <BookOpenIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{kb.fileName}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(kb.createdAt).toLocaleDateString()}
                </span>
                <button
                  className="ml-auto text-muted-foreground hover:text-red-500"
                  onClick={() => handleDelete(kb.id)}
                  type="button"
                >
                  <Trash2Icon className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
