import { createContext, useContext, useEffect, type ReactElement, type ReactNode } from 'react';

import type { IFieldSdk } from './types';

const FieldSdkContext = createContext<IFieldSdk | null>(null);

interface IFieldSdkProviderProps {
    sdk: IFieldSdk;
    children: ReactNode;
}

/** Makes the field SDK available to the editor and keeps the iframe as tall as its content. */
export function FieldSdkProvider({ sdk, children }: IFieldSdkProviderProps): ReactElement {
    useEffect(() => {
        sdk.window.startAutoResizer();

        return (): void => sdk.window.stopAutoResizer();
    }, [sdk]);

    return <FieldSdkContext.Provider value={sdk}>{children}</FieldSdkContext.Provider>;
}

export function useFieldSdk(): IFieldSdk {
    const sdk = useContext(FieldSdkContext);

    if (!sdk) {
        throw new Error('useFieldSdk must be used inside <FieldSdkProvider>.');
    }

    return sdk;
}
