import { Button, Flex, Heading, Note, Paragraph, Subheading, Switch } from '@contentful/f36-components';
import { useEffect, useMemo, useState, type ComponentType, type ReactElement } from 'react';

import { createMockFieldSdk } from '../sdk/createMockFieldSdk';
import { FieldSdkProvider } from '../sdk/FieldSdkProvider';
import styles from './Playground.module.css';

export interface IPlaygroundSample {
    label: string;
    value: unknown;
}

interface IPlaygroundProps {
    /** App name shown in the heading. */
    title: string;
    /** Namespaces the value kept in localStorage, so each app remembers its own. */
    storageKey: string;
    /** The editor component to run. */
    editor: ComponentType;
    /** Ready-made values to load with one click. */
    samples?: readonly IPlaygroundSample[];
}

const readStored = (storageKey: string): unknown => {
    try {
        const raw = window.localStorage.getItem(storageKey);

        return raw === null ? undefined : JSON.parse(raw);
    } catch {
        return undefined;
    }
};

/**
 * Runs an editor outside Contentful against an in-memory field, next to a live
 * view of the JSON it would store. This is what you see when you open an app's
 * URL directly instead of inside the Contentful web app.
 */
export function Playground({ title, storageKey, editor, samples = [] }: IPlaygroundProps): ReactElement {
    const Editor = editor;
    const key = `custom-apps:${storageKey}`;
    const sdk = useMemo(() => createMockFieldSdk({ initialValue: readStored(key) }), [key]);
    const [stored, setStored] = useState<unknown>(() => sdk.field.getValue());
    const [isDisabled, setIsDisabled] = useState(false);

    useEffect(
        () =>
            sdk.field.onValueChanged((value: unknown) => {
                setStored(value);

                if (value === undefined) {
                    window.localStorage.removeItem(key);
                } else {
                    window.localStorage.setItem(key, JSON.stringify(value));
                }
            }),
        [sdk, key],
    );

    return (
        <main className={styles.page}>
            <Heading marginBottom="spacingXs">{title}</Heading>
            <Paragraph marginBottom="spacingM">
                Local playground: the editor below is the real app, wired to an in-memory field instead of Contentful.
            </Paragraph>

            <Flex gap="spacingS" alignItems="center" flexWrap="wrap">
                <Button size="small" onClick={() => sdk.emitExternalValue(undefined)}>
                    Empty the field
                </Button>
                {samples.map((sample) => (
                    <Button key={sample.label} size="small" onClick={() => sdk.emitExternalValue(sample.value)}>
                        Load: {sample.label}
                    </Button>
                ))}
                <Switch
                    isChecked={isDisabled}
                    onChange={(event) => {
                        setIsDisabled(event.target.checked);
                        sdk.setDisabled(event.target.checked);
                    }}
                >
                    Read-only (no edit permission)
                </Switch>
            </Flex>

            <div className={styles.layout}>
                <section className={styles.panel} aria-label="Editor">
                    <FieldSdkProvider sdk={sdk}>
                        <Editor />
                    </FieldSdkProvider>
                </section>

                <section className={styles.panel} aria-label="Stored value">
                    <Subheading marginBottom="none">Stored JSON</Subheading>
                    {stored === undefined ? (
                        <Note variant="neutral" style={{ marginTop: '0.5rem' }}>
                            The field is empty: nothing is stored.
                        </Note>
                    ) : (
                        <pre className={styles.json} data-testid="stored-json">
                            {JSON.stringify(stored, null, 2)}
                        </pre>
                    )}
                </section>
            </div>
        </main>
    );
}
