import type { ReactNode } from 'react';

import type { IFieldSdk } from './types';

export interface IFieldSdkProviderProps {
    sdk: IFieldSdk;
    children: ReactNode;
}
