'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

const printPage = (): void => {
    window.print();
};

// Opens the browser print dialog; the print stylesheet in globals.css produces a clean,
// ink-friendly article layout and every browser offers "Save as PDF" from the same dialog.
export default function PrintButton(): React.JSX.Element {
    return (
        <Button
            variant="outline"
            size="sm"
            onClick={printPage}
            className="border-green-500/40 bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800 dark:bg-green-900/20 dark:text-green-300 dark:hover:bg-green-800/40 dark:hover:text-green-200 transition-colors text-xs w-full sm:w-auto"
            aria-label="Print or save this article as PDF"
        >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / PDF
        </Button>
    );
}
