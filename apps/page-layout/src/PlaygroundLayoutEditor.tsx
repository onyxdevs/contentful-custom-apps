/** Page Layout opened on its own: the editor, and the same editor in a modal that fills the window. */
import { Modal } from '@contentful/f36-components';
import { useState, type ReactElement } from 'react';

import { LayoutEditor } from './LayoutEditor';

export function PlaygroundLayoutEditor(): ReactElement {
    const [isFullScreen, setIsFullScreen] = useState(false);
    const close = (): void => setIsFullScreen(false);

    return (
        <>
            <LayoutEditor onFullScreen={() => setIsFullScreen(true)} />

            {/* Escape belongs to the editor: it cancels a drag and deselects */}
            <Modal isShown={isFullScreen} onClose={close} size="fullscreen" shouldCloseOnEscapePress={false}>
                {() => (
                    <>
                        <Modal.Header title="Page Layout" onClose={close} />
                        <Modal.Content>
                            <LayoutEditor />
                        </Modal.Content>
                    </>
                )}
            </Modal>
        </>
    );
}
