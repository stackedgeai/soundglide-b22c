import { View } from 'react-native';
import React from 'react';
import { sharedStyles } from 'utils/SharedStyles';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { Button, makeStyles } from '@rneui/themed';
import GoogleLogin from 'components/Login/GoogleLogin.js';
import AppleLogin from 'components/Login/AppleLogin.js';

export default function LoginForm({
  loginType,
  loadingLogin,
  loginEmail,
  loginPassword,
  setLoginEmail,
  setLoginPassword,
  onPressLogin
}) {
  const styles = useStyles();
  const shared = sharedStyles();

  return (
    <Animated.View
      key={loginType}
      entering={SlideInRight}
      exiting={SlideOutRight}
    >
      <BottomSheetTextInput
        value={loginEmail}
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
          setLoginEmail(text);
        }}
      />
      <BottomSheetTextInput
        secureTextEntry
        spellCheck={false}
        autoCorrect={true}
        autoCapitalize='none'
        value={loginPassword}
        placeholder='Password'
        textContentType='oneTimeCode'
        contextMenuHidden={true}
        style={styles.inputContainer}
        cursorColor={shared.primary.color}
        selectionColor={shared.primary.color}
        placeholderTextColor={shared.grey2.color}
        onChangeText={text =>
        {
          setLoginPassword(text);
        }}
      />
      <Button
        size='lg'
        radius={10}
        title="Log in"
        loading={loadingLogin}
        disabled={loadingLogin}
        buttonStyle={styles.loginTypeButton}
        containerStyle={{alignSelf: 'center'}}
        onPress={() => onPressLogin()}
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
