/**
 * The editor, large. Inside Contentful the app lives in a frame as wide as its field, so a modal of
 * its own could not be larger than that: Contentful opens the app once more, in a dialog. That second
 * frame has no field. What it stores goes over a channel to the editor in the field, which writes it,
 * so the list of references is kept as for any other change and nothing waits for the dialog to close.
 */
import type { IFullScreenParameters, IFullScreenResult, TField, TMessage } from './fullScreen.types';
import type { IContentfulSdk } from './sdk';

/**
 * Opens the dialog and writes what it sends through `field` until it is closed. A dialog that closes
 * to have an entry edited comes back once `edit` is done.
 */
export async function openFullScreen(
    dialogs: IContentfulSdk['dialogs'],
    field: TField,
    contentTypes: string[] | undefined,
    edit: (id: string) => Promise<void>,
): Promise<void> {
    for (;;) {
        const closed = await showDialog(dialogs, field, contentTypes);

        if (!closed) return;

        await edit(closed.edit);
    }
}

async function showDialog(
    dialogs: IContentfulSdk['dialogs'],
    field: TField,
    contentTypes: string[] | undefined,
): Promise<IFullScreenResult | undefined> {
    const name = `page-layout-${crypto.randomUUID()}`;
    const channel = new BroadcastChannel(name);
    const tell = (message: TMessage): void => channel.postMessage(message);
    const value: unknown = field.getValue() ?? undefined;
    const parameters: IFullScreenParameters = {
        channel: name,
        fieldId: field.id,
        locale: field.locale,
        isDisabled: field.getIsDisabled(),
        ...(value !== undefined && { value }),
        ...(contentTypes && { contentTypes }),
    };

    channel.onmessage = ({ data }: MessageEvent<TMessage>): void => {
        if (data.type !== 'write') return;

        const write: Promise<unknown> = data.value === undefined ? field.removeValue() : field.setValue(data.value);

        void write.then(
            () => tell({ type: 'written', id: data.id, isStored: true }),
            () => tell({ type: 'written', id: data.id, isStored: false }),
        );
    };

    const stopValue = field.onValueChanged((next: unknown) => tell({ type: 'value', value: next ?? undefined }));
    const stopDisabled = field.onIsDisabledChanged((isDisabled) => tell({ type: 'disabled', isDisabled }));

    try {
        const closed: unknown = await dialogs.openCurrentApp({
            title: 'Page Layout',
            width: 'fullWidth',
            minHeight: '80vh',
            // Escape belongs to the editor: it cancels a drag and deselects
            shouldCloseOnEscapePress: false,
            shouldCloseOnOverlayClick: true,
            parameters: parameters as never,
        });

        return typeof (closed as IFullScreenResult | undefined)?.edit === 'string'
            ? (closed as IFullScreenResult)
            : undefined;
    } finally {
        stopValue();
        stopDisabled();
        channel.close();
    }
}

/**
 * The field as the dialog has it: it starts from what the dialog was opened with, hears of every
 * change from the editor in the field, and a write is done when that editor says how it ended.
 */
export function fieldOverChannel(parameters: IFullScreenParameters): { field: TField; close: () => void } {
    const channel = new BroadcastChannel(parameters.channel);
    const valueListeners = new Set<(value: unknown) => void>();
    const disabledListeners = new Set<(isDisabled: boolean) => void>();
    const pending = new Map<number, (isStored: boolean) => void>();
    let { value, isDisabled } = parameters;
    let writes = 0;

    channel.onmessage = ({ data }: MessageEvent<TMessage>): void => {
        if (data.type === 'value') {
            value = data.value;
            valueListeners.forEach((listener) => listener(value));
        } else if (data.type === 'disabled') {
            isDisabled = data.isDisabled;
            disabledListeners.forEach((listener) => listener(isDisabled));
        } else if (data.type === 'written') {
            pending.get(data.id)?.(data.isStored);
            pending.delete(data.id);
        }
    };

    const write = (next?: unknown): Promise<void> =>
        new Promise((resolve, reject) => {
            const id = (writes += 1);
            const message: TMessage = { type: 'write', id, value: next };

            pending.set(id, (isStored) => (isStored ? resolve() : reject(new Error('The layout was not stored.'))));
            channel.postMessage(message);
        });

    return {
        close: () => channel.close(),
        field: {
            id: parameters.fieldId,
            locale: parameters.locale,
            getValue: () => value as never,
            setValue: async (next) => {
                await write(next);

                return next as never;
            },
            removeValue: () => write(),
            onValueChanged: (listener: (value: never) => void) => {
                valueListeners.add(listener as (value: unknown) => void);

                return () => valueListeners.delete(listener as (value: unknown) => void);
            },
            getIsDisabled: () => isDisabled,
            onIsDisabledChanged: (listener) => {
                disabledListeners.add(listener);

                return () => disabledListeners.delete(listener);
            },
        },
    };
}
