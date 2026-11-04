import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Topic } from '../../core/model/topic.interface';

@Component({
  imports: [MatButtonModule, MatCardModule],
  selector: 'app-topicscard',
  styleUrl: './topiccard.component.scss',
  templateUrl: './topiccard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopiccardComponent {
  @Input({ required: true }) topic!: Topic;
  @Output() subscribe = new EventEmitter<Topic>();

  protected onSubscribe(): void {
    this.subscribe.emit(this.topic);
  }
}
