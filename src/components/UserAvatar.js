import { Avatar, makeStyles } from '@rneui/themed';
import React from 'react';
import { sharedStyles } from 'utils/SharedStyles';
import { DEFAULT_NAME, getTitle } from 'utils/global';
import { CachedImage } from '@georstat/react-native-image-cache';

// a template class used as foundation for new components
export default function UserAvatar({
    size = 30,
    uri = null,
    style = null,
    radius = 100,
    name = DEFAULT_NAME
})
{
    const styles = useStyles();
    const shared = sharedStyles();

    return (
        uri
        ?
        <CachedImage
            source={uri}
            style={style}
            imageStyle={style}
            resizeMode='cover'
            borderRadius={radius}
            placeholderStyle={{
                backgroundColor: 'transparent'
            }}
        />
        :
        <Avatar
            title={name && name !== DEFAULT_NAME && getTitle(name)}
            placeholderStyle={{
                backgroundColor: 'transparent'
            }}
            titleStyle={{
                fontSize: size,
                fontWeight: '500',
                color: shared.success.color
            }}
            containerStyle={[
                style || shared.mainAvatar,
                {
                    borderWidth: style?.borderWidth || 1,
                    borderRadius: style?.borderRadius || radius,
                    borderColor: style?.borderColor || shared.primary.color,
                    backgroundColor: style?.backgroundColor || shared.listItem.color
                }
            ]}
            icon={{
                size: size,
                name: 'person',
                type: 'ionicon',
                color: shared.success.color
            }}
        />
    );
}

const useStyles = makeStyles(theme => ({}));