import React, { createContext, useContext, useEffect, useState } from 'react';
import Voice from '@react-native-voice/voice';
import { makeStyles } from '@rneui/themed';

export const UserSpeechContext = createContext();

export const useUserSpeech = () => useContext(UserSpeechContext);

export const UserSpeechProvider = ({children}) =>
{
  const styles = useStyles();

  const [activeSpeech, setActiveSpeech] = useState('');

  useEffect(() =>
  {
    Voice.onSpeechStart = () =>
    {
      setActiveSpeech('');
      console.log("speech start");
    }
    Voice.onSpeechEnd = () =>
    {
      setActiveSpeech('');
      console.log("speech end");
    }
    Voice.onSpeechResults = out =>
    {
      if(out?.value?.length)
        setActiveSpeech(out?.value[0]);
    }
  }, []);

  return (
    <UserSpeechContext.Provider
      value={{activeSpeech}}
    >
      {children}
    </UserSpeechContext.Provider>
  );
};

const useStyles = makeStyles(theme => ({
}));
