import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function BillNotesCard({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Messages on the bill</CardTitle>
        <CardDescription>Translated to English where needed</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-2 text-sm">
          {notes.map((note, index) => (
            <li key={index} className="rounded-lg bg-muted/50 p-2.5">
              {note}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
