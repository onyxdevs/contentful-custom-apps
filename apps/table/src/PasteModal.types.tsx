export interface IPasteModalProps {
    isShown: boolean;
    /** Whether confirming will overwrite cells that already contain text. */
    willReplaceContent: boolean;
    onClose: () => void;
    onPaste: (rows: string[][]) => void;
}
