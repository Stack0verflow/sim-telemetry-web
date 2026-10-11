import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MySetups } from './my-setups';

describe('MySetups', () => {
    let component: MySetups;
    let fixture: ComponentFixture<MySetups>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [MySetups],
        }).compileComponents();

        fixture = TestBed.createComponent(MySetups);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
