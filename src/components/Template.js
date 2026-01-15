import { View } from 'react-native';
import { makeStyles } from '@rneui/themed';
import React, { useContext } from 'react';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';

// a template class used as foundation for new components
export default function Template({navigation})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);

    return (
        <View style={styles.container}>
        </View>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.background
    }
}));