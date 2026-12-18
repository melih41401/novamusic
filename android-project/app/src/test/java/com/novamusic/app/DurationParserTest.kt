package com.novamusic.app

import com.novamusic.app.data.remote.IsoDurationParser
import org.junit.Assert.assertEquals
import org.junit.Test

class DurationParserTest {
    @Test
    fun parsesStandardMinutesAndSeconds() {
        val ms = IsoDurationParser.parseToMillis("PT3M42S")
        assertEquals(222_000L, ms)
        assertEquals("3:42", IsoDurationParser.formatMillis(ms))
    }

    @Test
    fun parsesHoursMinutesSeconds() {
        val ms = IsoDurationParser.parseToMillis("PT1H05M09S")
        assertEquals("1:05:09", IsoDurationParser.formatMillis(ms))
    }
}
