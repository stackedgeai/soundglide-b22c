import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { makeStyles } from "@rneui/themed";

export const sharedStyles = makeStyles(theme => ({
    primary: {
        color: theme.colors.primary
    },
    primaryBG: {
        backgroundColor: theme.colors.primary
    },
    success: {
        color: theme.colors.success
    },
    successBG: {
        backgroundColor: theme.colors.success
    },
    error: {
        color: theme.colors.error
    },
    errorBG: {
        backgroundColor: theme.colors.error
    },
    background: {
        backgroundColor: theme.colors.background
    },
    black: {
        color: theme.colors.black
    },
    white: {
        color: theme.colors.white
    },
    grey2: {
        color: theme.colors.grey2
    },
    grey4: {
        color: theme.colors.grey4
    },
    grey5: {
        color: theme.colors.grey5
    },
    greyOutline: {
        color: theme.colors.greyOutline
    },
    listItem: {
        color: theme.colors.list_item
    },
    mainAvatar: {
        width: Math.min(wp(16), 75),
        height: Math.min(wp(16), 75),
        marginRight: 10,
        borderRadius: 100
    },
    tinyAvatarBadge: {
        bottom: 0,
        left: wp(10),
        width: wp(8),
        height: wp(8),
        borderRadius: 100,
        position: 'absolute'
    },
}));