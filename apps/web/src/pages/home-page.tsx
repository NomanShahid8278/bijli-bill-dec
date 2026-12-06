import { Calculator, FileJson, MessageSquareText, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BillList } from '@/features/bills/components/bill-list';
import { SampleGallery } from '@/features/bills/components/sample-gallery';
import { UploadDropzone } from '@/features/bills/components/upload-dropzone';

const FEATURES = [
  { icon: FileJson, title: 'Exact extraction', text: 'Readings, charges, taxes, dates and payable amounts as printed — validated by arithmetic checks.' },
  { icon: Calculator, title: 'Math done in code', text: 'Averages, trends, seasonal gaps and forecasts are computed deterministically, never guessed.' },
  { icon: MessageSquareText, title: 'Ask anything', text: 'Plain-English answers grounded only in your bill, with estimates clearly labelled.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Names, addresses, CNIC and account numbers are never extracted or shown.' },
];

export function HomePage() {
  return (
    <div className="grid gap-10">
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-[1.1fr_1fr] lg:pt-10">
        <div>
          <Badge className="mb-4">
            <Sparkles /> AI bill decoder for Pakistan
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Understand your <span className="text-gradient">bijli</span> bill in seconds.
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            Upload a K-Electric, LESCO or IESCO bill. We pull out every reading, charge and tax, chart your usage history and answer your questions in plain language.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="flex gap-3 rounded-xl p-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
                  <feature.icon className="size-4.5" />
                </span>
                <div>
                  <div className="text-sm font-medium">{feature.title}</div>
                  <div className="text-xs text-muted-foreground">{feature.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <Card className="p-2">
          <UploadDropzone />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Try a sample bill</CardTitle>
            <CardDescription>Bills from the challenge dataset. Click one to decode it.</CardDescription>
          </CardHeader>
          <CardContent>
            <SampleGallery />
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Recent bills</CardTitle>
            <CardDescription>Your decoded bills, saved in MongoDB.</CardDescription>
          </CardHeader>
          <CardContent>
            <BillList limit={12} />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
