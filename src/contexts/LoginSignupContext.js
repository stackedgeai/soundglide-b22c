import React, { createContext, useContext, useCallback, useMemo, useState } from 'react';
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Dimensions, Keyboard, View } from 'react-native';
import { emailCreate, emailSignIn } from 'api/auth';
import GlobalContext from 'contexts/GlobalContext';
import SignUpForm from 'components/Login/SignUpForm';
import LoginForm from 'components/Login/LoginForm';
import { Button, ButtonGroup, Icon, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';

export const LoginSignupContext = createContext();

export const useLoginSignup = () => useContext(LoginSignupContext);

export const LoginSignupProvider = ({ children }) =>
{
  const globals = useContext(GlobalContext);
  const shared = sharedStyles();
  const styles = useStyles();

  const loginTypeLabels = ["Sign up", "Log in"];
  const snapPoints = useMemo(() => ['80%'], []);

  const [loginType, setLoginType] = useState(0);
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingSignup, setLoadingSignup] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');

  const [pressedNext, setPressedNext] = useState(false);

  const resetSignupInputs = () =>
  {
    Keyboard.dismiss();
    setSignupName('');
    setSignupEmail('');
    setSignupPassword('');
    setSignupConfirmPassword('');
    setPressedNext(false);
  }

  const resetLoginInputs = () =>
  {
    Keyboard.dismiss();
    setLoginEmail('');
    setLoginPassword('');
  }

  const onPressSignup = () =>
  {
    Keyboard.dismiss();
    if(!pressedNext)
    {
      if(!signupEmail?.includes('@'))
        globals.alert("error", "Invalid input", "Please enter a valid email address");
      else
        setPressedNext(true);
      return;
    }
    if(signupPassword?.length < 6)
    {
      globals.alert("error", "Invalid input", "Choose a password with at least 6 letters");
      return;
    }
    else if(signupPassword !== signupConfirmPassword)
    {
      globals.alert("error", "Invalid input", "Passwords do not match");
      return;
    }
    else if(!signupName?.length)
    {
      globals.alert("error", "Invalid input", "Please enter your full name");
      return;
    }
    else if(!signupEmail?.includes('@'))
    {
      globals.alert("error", "Invalid input", "Please enter a valid email address");
      return;
    }
    setLoadingSignup(true);
    emailCreate(signupName, signupEmail, signupPassword).then(cred =>
    {
      if(cred)
        globals.handleAuth(cred);
      resetSignupInputs();
      setTimeout(() => globals.hideLoginSheet(), 250);
    })
    .catch(error =>
    {
      console.log(error);
      if(error?.code === 'auth/email-already-in-use')
      {
        globals.alert("error", "Invalid credentials", 'Email address is already in use');
      }
      else if(error?.code === "auth/invalid-email")
      {
        globals.alert("error", "Invalid credentials", 'Email address is badly formatted.');
      }
      else if(error?.code === "auth/too-many-requests")
      {
        globals.alert("error", "Invalid credentials", 'Too many failed attempts, please try again later.');
      }
      else if(error?.code === "auth/weak-password")
      {
        globals.alert("error", "Invalid credentials", 'Password should be at least 6 characters');
      }
    })
    .finally(() =>
    {
      setTimeout(() => setLoadingSignup(false), 50);
    });
  }

  const onPressLogin = () =>
  {
    Keyboard.dismiss();
    if(!loginPassword?.length)
    {
      globals.alert("error", "Invalid input", "Please enter a valid password");
      return;
    }
    else if(!loginEmail?.includes('@'))
    {
      globals.alert("error", "Invalid input", "Please enter a valid email address");
      return;
    }
    setLoadingLogin(true);
    emailSignIn(loginEmail, loginPassword).then(user =>
    {
      if(user)
        globals.handleAuth(user);
      resetLoginInputs();
      setTimeout(() => globals.hideLoginSheet(), 250);
    })
    .catch(error =>
    {
      console.log(error);
      if(error?.code === "auth/invalid-email")
      {
        globals.alert("error", "Invalid credentials", "Invalid email address.");
      }
      else if(error?.code === "auth/user-not-found")
      {
        globals.alert("error", "Invalid credentials", "User not found. Check your email and password.");
      }
      else if(error?.code === "auth/wrong-password")
      {
        globals.alert("error", "Invalid credentials", "Incorrect password.");
      }
      else if(error?.code === "auth/too-many-requests")
      {
        globals.alert("error", "Invalid credentials", "Too many failed attempts, please try again later.");
      }
      else if(error?.code === "auth/user-disabled")
      {
        globals.alert("error", "Invalid credentials", "This account was disabled.");
      }
      else
      {
        globals.alert("error", "Invalid credentials", "Check your email and password.");
      }
    })
    .finally(() =>
    {
      setTimeout(() => setLoadingLogin(false), 50);
    });
  }

  const renderBackdrop = useCallback(props => (
    <BottomSheetBackdrop
      {...props}
      opacity={0.5}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      onPress={() =>
      {
        resetLoginInputs();
        resetSignupInputs();
      }}
    />
  ),
  []);

  return (
    <LoginSignupContext.Provider
      value={{
        loginType,
        loadingLogin,
        loadingSignup,
        loginEmail,
        loginPassword,
        signupName,
        signupEmail,
        signupPassword,
        signupConfirmPassword,

        setLoginType,
        setLoadingLogin,
        setLoadingSignup,
        setLoginEmail,
        setLoginPassword,
        setSignupName,
        setSignupEmail,
        setSignupPassword,
        setSignupConfirmPassword,

        pressedNext,
        setPressedNext,

        onPressLogin,
        onPressSignup,
        resetLoginInputs,
        resetSignupInputs,
      }}
    >
      {children}
      <BottomSheetModal
        index={0}
        snapPoints={snapPoints}
        ref={globals.loginSheetRef}
        animateOnMount={true}
        enableDynamicSizing={true}
        enablePanDownToClose={true}
        handleComponent={() => null}
        keyboardBehavior='interactive'
        keyboardBlurBehavior='restore'
        android_keyboardInputMode='adjustResize'
        maxDynamicContentSize={Dimensions.get('window').height * 0.85}
        backdropComponent={renderBackdrop}
        onDismiss={() =>
        {
          resetLoginInputs();
          resetSignupInputs();
        }}
      >
        <BottomSheetScrollView
          directionalLockEnabled={true}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps='handled'
          contentContainerStyle={{flexGrow: 1, padding: 0}}
        >
          <View
            style={{
              margin: 10,
              flexDirection: 'row',
              justifyContent: 'space-between'
            }}
          >
            <ButtonGroup
              buttons={loginTypeLabels}
              selectedIndex={loginType}
              innerBorderStyle={{width: 0}}
              textStyle={styles.buttonGroupText}
              buttonStyle={styles.buttonGroupButton}
              selectedTextStyle={styles.buttonGroupText}
              containerStyle={styles.buttonGroupContainer}
              selectedButtonStyle={styles.selectedLoginType}
              onPress={i =>
              {
                if(i !== loginType)
                {
                  setLoginType(i);
                }
                if(i === 1)
                {
                  resetSignupInputs();
                }
                else if(i === 0)
                {
                  resetLoginInputs();
                }
              }}
            />
            <Button
              type='clear'
              onPress={() => globals.hideLoginSheet()}
              icon={
                <Icon
                  name="close"
                  type='ionicon'
                  color={shared.black.color}
                />
              }
            />
          </View>
          {
          loginType === 0
          ?
          <SignUpForm
            loginType={loginType}
            loadingSignup={loadingSignup}
            signupName={signupName}
            signupEmail={signupEmail}
            signupPassword={signupPassword}
            signupConfirmPassword={signupConfirmPassword}
            setSignupName={setSignupName}
            setSignupEmail={setSignupEmail}
            setSignupPassword={setSignupPassword}
            setSignupConfirmPassword={setSignupConfirmPassword}
            pressedNext={pressedNext}
            onPressSignup={onPressSignup}
          />
          :
          <LoginForm
            loginType={loginType}
            loadingLogin={loadingLogin}
            loginEmail={loginEmail}
            loginPassword={loginPassword}
            setLoginEmail={setLoginEmail}
            setLoginPassword={setLoginPassword}
            onPressLogin={onPressLogin}
          />
          }
        </BottomSheetScrollView>
      </BottomSheetModal>
    </LoginSignupContext.Provider>
  );
};

const useStyles = makeStyles(theme => ({
  buttonGroupContainer: {
    width: 175,
    borderWidth: 0,
    marginHorizontal: 0,
    paddingHorizontal: 0
  },
  buttonGroupButton: {
    borderBottomWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'transparent'
  },
  selectedLoginType: {
    borderBottomWidth: 2,
    backgroundColor: 'transparent',
    borderColor: theme.colors.primary
  },
  buttonGroupText: {
    fontSize: 14,
    color: theme.colors.primary
  }
}));
