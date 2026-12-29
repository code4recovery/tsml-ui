import { useEffect } from 'react';

import { Global } from '@emotion/react';
import { Outlet } from 'react-router-dom';

import {
  DataProvider,
  ErrorProvider,
  FilterProvider,
  InputProvider,
  LocationProvider,
  SettingsProvider,
  useData,
  useInput,
  useLocation,
  useSettings,
} from '../hooks';
import { globalCss } from '../styles';

import { Alert, Controls, DynamicHeight, Loading, Map, Table, Title } from './';

export default function TsmlUI({
  google,
  locationiq,
  settings: userSettings,
  src,
  timezone,
}: {
  google?: string;
  locationiq?: string;
  settings?: TSMLReactConfig;
  src?: string;
  timezone?: string;
}) {
  useEffect(() => {
    console.log(
      'TSML UI meeting finder: https://github.com/code4recovery/tsml-ui'
    );

    // add body class to help people style their pages
    document.body.classList.add('tsml-ui');
    return () => {
      document.body.classList.remove('tsml-ui');
    };
  }, []);

  return (
    <ErrorProvider>
      <SettingsProvider locationiq={locationiq} userSettings={userSettings}>
        <InputProvider>
          <LocationProvider>
            <DataProvider google={google} src={src} timezone={timezone}>
              <FilterProvider>
                <Global styles={globalCss} />
                <DynamicHeight>
                  <Outlet />
                </DynamicHeight>
              </FilterProvider>
            </DataProvider>
          </LocationProvider>
        </InputProvider>
      </SettingsProvider>
    </ErrorProvider>
  );
}

export const Index = () => {
  const { waitingForData } = useData();
  const { input } = useInput();
  const { waitingForLocation } = useLocation();
  const { settings } = useSettings();
  return waitingForData ? (
    <Loading />
  ) : (
    <>
      <Title />
      {settings.show.controls && <Controls />}
      {waitingForLocation ? (
        <Loading />
      ) : (
        <>
          <Alert />
          {input.view === 'map' ? <Map /> : <Table />}
        </>
      )}
    </>
  );
};
