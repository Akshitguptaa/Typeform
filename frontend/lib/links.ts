/** Absolute shareable url of a published form (must run in the browser). */
export const publicUrl = (slug: string) => `${window.location.origin}/f/${slug}`;

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
