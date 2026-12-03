import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Check, Loader2, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { updateChatGroup } from "@/lib/recommend.functions";
import { moderateProfileImage } from "@/lib/moderation.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const TTL = 60 * 60 * 24 * 365 * 10;

/** Rename a group chat and change its photo. Shared with every member. */
export function ChatGroupSettings({
  participantKey,
  me,
  currentName,
  fallbackName,
}: {
  participantKey: string;
  me: string;
  currentName: string | null;
  fallbackName: string;
}) {
  const qc = useQueryClient();
  const save = useServerFn(updateChatGroup);
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(currentName ?? "");
  const refresh = () => qc.invalidateQueries({ queryKey: ["chat-groups"] });

  const rename = useMutation({
    mutationFn: () => save({ data: { participant_key: participantKey, name: name.trim() || null } }),
    onSuccess: () => {
      setEditing(false);
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't rename"),
  });

  const photo = useMutation({
    mutationFn: async (file: File) => {
      if (!ALLOWED.includes(file.type)) throw new Error("Use a JPEG, PNG, WebP, or GIF image.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Image must be under 5MB.");
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${me}/group-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { cacheControl: "3600" });
      if (error) throw error;
      const { data: signed, error: sErr } = await supabase.storage.from("avatars").createSignedUrl(path, TTL);
      if (sErr || !signed?.signedUrl) throw sErr ?? new Error("Upload failed");
      const check = await moderateProfileImage({ data: { url: signed.signedUrl, bucket: "avatars", path } });
      if (!check.safe) throw new Error("This image was blocked by our content filter.");
      await save({ data: { participant_key: participantKey, avatar_url: signed.signedUrl } });
    },
    onSuccess: () => {
      toast.success("Group photo updated");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't update the photo"),
  });

  if (editing) {
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          rename.mutate();
        }}
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={fallbackName} maxLength={60} autoFocus aria-label="Group name" />
        <Button type="submit" size="icon" aria-label="Save name" disabled={rename.isPending}>
          <Check className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" aria-label="Cancel" onClick={() => setEditing(false)}>
          <X className="h-4 w-4" />
        </Button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-6 w-6 text-muted-foreground hover:text-foreground [&_svg]:h-3 [&_svg]:w-3"
        title="Rename group"
        aria-label="Rename group"
        onClick={() => setEditing(true)}
      >
        <Pencil />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-6 w-6 text-muted-foreground hover:text-foreground [&_svg]:h-3 [&_svg]:w-3"
        title="Change group photo"
        aria-label="Change group photo"
        disabled={photo.isPending}
        onClick={() => fileRef.current?.click()}
      >
        {photo.isPending ? <Loader2 className="animate-spin" /> : <Camera />}
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept={ALLOWED.join(",")}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) photo.mutate(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
