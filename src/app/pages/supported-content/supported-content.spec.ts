import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SupportedContent } from './supported-content';

describe('SupportedContent', () => {
    let component: SupportedContent;
    let fixture: ComponentFixture<SupportedContent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SupportedContent],
        }).compileComponents();

        fixture = TestBed.createComponent(SupportedContent);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
