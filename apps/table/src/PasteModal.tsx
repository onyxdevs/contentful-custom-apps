import { FormControl, ModalConfirm, Textarea } from '@contentful/f36-components';
import { useState, type ReactElement } from 'react';

import { parsePastedTable } from './tableData';

interface IPasteModalProps {
    isShown: boolean;
    /** Whether confirming will overwrite cells that already contain text. */
    willReplaceContent: boolean;
    onClose: () => void;
    onPaste: (rows: string[][]) => void;
}

export function PasteModal({ isShown, willReplaceContent, onClose, onPaste }: IPasteModalProps): ReactElement {
    const [text, setText] = useState('');
    const [error, setError] = useState<string | undefined>();

    const close = (): void => {
        setText('');
        setError(undefined);
        onClose();
    };

    const confirm = (): void => {
        const parsed = parsePastedTable(text);

        if (parsed.error !== undefined) {
            setError(parsed.error);

            return;
        }

        onPaste(parsed.rows);
        close();
    };

    return (
        <ModalConfirm
            isShown={isShown}
            title="Paste table data"
            confirmLabel={willReplaceContent ? 'Replace table' : 'Create table'}
            intent={willReplaceContent ? 'negative' : 'positive'}
            onCancel={close}
            onConfirm={confirm}
        >
            <FormControl isRequired isInvalid={error !== undefined} marginBottom="none">
                <FormControl.Label>Table data</FormControl.Label>
                <Textarea
                    rows={8}
                    value={text}
                    placeholder="Paste cells copied from a spreadsheet, or the JSON from another table field."
                    onChange={(event) => {
                        setText(event.target.value);
                        setError(undefined);
                    }}
                />
                <FormControl.HelpText>
                    {willReplaceContent
                        ? 'This replaces every row and column of the current table.'
                        : 'Cells copied from Excel, Numbers or Google Sheets work as they are.'}
                </FormControl.HelpText>
                {error !== undefined && <FormControl.ValidationMessage>{error}</FormControl.ValidationMessage>}
            </FormControl>
        </ModalConfirm>
    );
}
