import React, { useContext, useState } from 'react';
import { makeStyles, Button, Image } from '@rneui/themed';
import GlobalContext from 'contexts/GlobalContext.js';
import { Alert, View } from 'react-native';
import { GOOGLE_ICON } from 'utils/global.js';
import { googleSignIn } from 'api/auth.js';

export default function GoogleLogin({onSubmit = null})
{
    const styles = useStyles();
    const globals = useContext(GlobalContext);
    const [loading, setLoading] = useState(false);

    if(globals.uid && globals.provider !== "google.com")
        return <View style={{height: 0}} />;
    return (
        <Button
            loading={loading}
            title={globals.uid ? "Sign out of Google" : "Sign in with Google"}
            buttonStyle={{
                height: 40,
                width: 250,
                margin: 2,
                alignSelf: 'center',
                backgroundColor: '#4285F4'
            }}
            titleStyle={styles.text}
            icon={<Image source={{uri: GOOGLE_ICON}} style={{height: 25, width: 25}} />}
            onPress={() =>
            {
                if(globals.uid)
                    Alert.alert('Log out', 'Sign out of Google account?',
                        [{text: "Cancel", style: 'cancel'},
                        {text: "Yes", style: 'destructive',
                        onPress: () =>
                        {
                            setLoading(true);
                            globals.logOut().then(() =>
                            {
                                if(onSubmit)
                                    onSubmit();
                            }).finally(() => setLoading(false));
                        }}]);
                else
                {
                    googleSignIn().then(user =>
                    {
                        if(user)
                            globals.handleAuth(user);
                        if(onSubmit)
                            onSubmit();
                        globals.hideLoginSheet();
                    });
                }
            }}
        />
    );
}

const useStyles = makeStyles(theme => ({
    text: {
        fontSize: 15,
        fontWeight: '500',
        paddingHorizontal: 5,
        color: theme.colors.white
    }
}));