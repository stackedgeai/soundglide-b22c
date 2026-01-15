import React, { useContext, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import { makeStyles, Button, Icon } from '@rneui/themed';
import GlobalContext from 'contexts/GlobalContext.js';
import { Alert, View, Platform } from 'react-native';
import { appleSignIn } from 'api/auth.js';
import { sha256 } from 'js-sha256';
import { merge } from 'utils/global.js';

export default function AppleLogin({onSubmit = null})
{
    const styles = useStyles();
    const globals = useContext(GlobalContext);
    const [loggingOut, setLoggingOut] = useState(false);

    if(globals.uid && globals.provider !== "apple.com" || Platform.OS === "android")
        return <View style={{height: 0}} />;
    if(globals.uid)
    {
        return (
            <Button title="Sign out of Apple"
                loading={loggingOut}
                buttonStyle={styles.appleLogin}
                titleStyle={styles.logoutText}
                icon={<Icon
                    size={14}
                    type="ionicon"
                    name="logo-apple"
                    iconStyle={styles.icon}
                />}
                onPress={() =>
                {
                    Alert.alert('Log out', 'Sign out of Apple account?',
                        [{text: "Cancel", style: 'cancel'},
                        {text: "OK", style: 'destructive',
                        onPress: () =>
                        {
                            setLoggingOut(true);
                            globals.handleLogout().finally(() =>
                            {
                                setLoggingOut(false);
                            });
                        }}]);
                }}
            />
        );
    }
    return (
        <AppleAuthentication.AppleAuthenticationButton
            style={styles.appleLogin}
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={
                globals.colorScheme === "dark"
                ?
                AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                :
                AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            onPress={async () =>
            {
                try
                {
                    const nonce = "CUSTOM STRING";
                    const credential = await AppleAuthentication.signInAsync({
                        requestedScopes: [
                            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                            AppleAuthentication.AppleAuthenticationScope.EMAIL,
                        ],
                        nonce: sha256(nonce),
                    });
                    const first = credential?.fullName?.givenName;
                    const name = first ? first + " " + (credential?.fullName?.familyName || "") : '';
                    appleSignIn(credential?.identityToken, nonce, name?.trim()).then(user =>
                    {
                        if(user)
                        {
                            const withName = merge(user, {displayName: name?.trim()});
                            globals.handleAuth(withName);
                        }
                        if(onSubmit)
                            onSubmit();
                        globals.hideLoginSheet();
                    });
                }
                catch(e)
                {
                    console.log(e);
                }
            }}
        />
    );
}

const useStyles = makeStyles(theme => ({
    appleLogin: {
        height: 40,
        width: 250,
        margin: 2,
        alignSelf: 'center',
        backgroundColor: theme.colors.black
    },
    logoutText: {
        fontSize: 15,
        fontWeight: '500',
        paddingHorizontal: 5,
        color: theme.colors.white
    },
    icon: {
        color: theme.colors.white
    }
}));