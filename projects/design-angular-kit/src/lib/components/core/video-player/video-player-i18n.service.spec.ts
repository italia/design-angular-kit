import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import videoJsEn from 'video.js/dist/lang/en.json';
import en from '../../../../../assets/i18n/en.json';
import { VideoPlayerI18nService } from './video-player-i18n.service';

describe('VideoPlayerI18nService', () => {
  it('should pass the English texts to video.js when the language is English', () => {
    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot()] });

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    translate.use('en');

    const { language, languages } = TestBed.inject(VideoPlayerI18nService).getLanguage();

    expect(language).toBe('en');
    expect(videoJsEn).toMatchObject(languages['en']);
  });
});
