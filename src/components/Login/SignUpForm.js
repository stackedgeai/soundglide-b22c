import { View } from 'react-native';
import React from 'react';
import { sharedStyles } from 'utils/SharedStyles';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import Animated, { FadeInDown, FadeOutDown, SlideInLeft, SlideOutLeft } from 'react-native-reanimated';
import { Button, makeStyles } from '@rneui/themed';
import GoogleLogin from 'components/Login/GoogleLogin.js';
import AppleLogin from 'components/Login/AppleLogin.js';

export default function SignUpForm({
  loginType,
  loadingSignup,
  signupName,
  signupEmail,
  signupPassword,
  signupConfirmPassword,
  setSignupName,
  setSignupEmail,
  setSignupPassword,
  setSignupConfirmPassword,

  pressedNext,
  onPressSignup
}) {
  const styles = useStyles();
  const shared = sharedStyles();

  return (
    <Animated.View
      key={loginType}
      entering={SlideInLeft}
      exiting={SlideOutLeft}
    >
      <BottomSheetTextInput
        value={signupEmail}
        spellCheck={false}
        autoCorrect={true}
        autoCapitalize='none'
        placeholder='Email address'
        keyboardType='email-address'
        contextMenuHidden={true}
        style={styles.inputContainer}
        cursorColor={shared.primary.color}
        selectionColor={shared.primary.color}
        placeholderTextColor={shared.grey2.color}
        onChangeText={text =>
        {
          setSignupEmail(text);
        }}
      />
      {
      pressedNext
      ?
      <Animated.View
        key={pressedNext}
        entering={FadeInDown}
        exiting={FadeOutDown}
      >
      <BottomSheetTextInput
        value={signupName}
        spellCheck={false}
        autoCorrect={true}
        autoCapitalize='words'
        placeholder='Full name'
        contextMenuHidden={true}
        style={styles.inputContainer}
        cursorColor={shared.primary.color}
        selectionColor={shared.primary.color}
        placeholderTextColor={shared.grey2.color}
        onChangeText={text =>
        {
          setSignupName(text);
        }}
      />
      <BottomSheetTextInput
        secureTextEntry
        spellCheck={false}
        autoCorrect={true}
        autoCapitalize='none'
        value={signupPassword}
        placeholder='Password'
        textContentType='oneTimeCode'
        contextMenuHidden={true}
        style={styles.inputContainer}
        cursorColor={shared.primary.color}
        selectionColor={shared.primary.color}
        placeholderTextColor={shared.grey2.color}
        onChangeText={text =>
        {
          setSignupPassword(text);
        }}
      />
      <BottomSheetTextInput
        secureTextEntry
        spellCheck={false}
        autoCorrect={true}
        autoCapitalize='none'
        value={signupConfirmPassword}
        placeholder='Confirm password'
        textContentType='oneTimeCode'
        contextMenuHidden={true}
        style={styles.inputContainer}
        cursorColor={shared.primary.color}
        selectionColor={shared.primary.color}
        placeholderTextColor={shared.grey2.color}
        onChangeText={text =>
        {
          setSignupConfirmPassword(text);
        }}
      />
      </Animated.View>
      :
      null
      }
      <Button
        size='lg'
        radius={10}
        title={pressedNext ? "Sign up" : "Next"}
        loading={loadingSignup}
        disabled={loadingSignup}
        buttonStyle={styles.loginTypeButton}
        containerStyle={{alignSelf: 'center'}}
        onPress={() => onPressSignup()}
      />
      <View style={{height: 20}} />
      <GoogleLogin />
      <View style={{height: 5}} />
      <AppleLogin />
    </Animated.View>
  );
}

const useStyles = makeStyles(theme => ({
  inputContainer: {
    padding: 10,
    fontSize: 14,
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 10,
    marginHorizontal: 20,
    borderColor: theme.colors.grey4
  },
  loginTypeButton: {
    minWidth: 100,
    alignSelf: 'center'
  }
}));
